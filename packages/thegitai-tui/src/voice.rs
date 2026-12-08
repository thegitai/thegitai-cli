use std::fs::{self, File};
use std::io::{BufWriter, Seek, SeekFrom, Write};
use std::path::PathBuf;
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::thread;
use std::time::{Duration, Instant};

use crate::protocol::TuiEvent;

pub const SAMPLE_RATE: u32 = 16_000;
const LEVEL_WINDOW: usize = (SAMPLE_RATE / 10) as usize;
const HEADER_BYTES: u64 = 44;
const TAIL: Duration = Duration::from_millis(150);

enum Stop {
    Finish,
    Cancel,
}

pub struct Voice {
    events: Sender<TuiEvent>,
    active: Option<Sender<Stop>>,
}

impl Voice {
    pub fn new(events: Sender<TuiEvent>) -> Self {
        Self {
            events,
            active: None,
        }
    }

    pub fn start(&mut self, path: String, max_seconds: u32) {
        self.cancel();
        let (stop_tx, stop_rx) = mpsc::channel();
        self.active = Some(stop_tx);
        let events = self.events.clone();
        thread::spawn(move || {
            let file = PathBuf::from(&path);
            if let Err((code, detail)) = record(&file, max_seconds.max(1), &stop_rx, &events) {
                let _ = fs::remove_file(&file);
                let _ = events.send(TuiEvent::VoiceError { code, detail, path });
            }
        });
    }

    pub fn stop(&mut self) {
        if let Some(stop) = &self.active {
            let _ = stop.send(Stop::Finish);
        }
    }

    pub fn cancel(&mut self) {
        if let Some(stop) = self.active.take() {
            let _ = stop.send(Stop::Cancel);
        }
    }

    pub fn probe(&self) {
        let events = self.events.clone();
        thread::spawn(move || {
            let event = match source::probe() {
                Ok(detail) => TuiEvent::VoiceProbe {
                    ok: true,
                    code: String::new(),
                    detail,
                },
                Err((code, detail)) => TuiEvent::VoiceProbe {
                    ok: false,
                    code,
                    detail,
                },
            };
            let _ = events.send(event);
        });
    }
}

impl Drop for Voice {
    fn drop(&mut self) {
        self.cancel();
    }
}

type Failure = (String, String);

fn failure(code: &str, detail: impl Into<String>) -> Failure {
    (code.to_string(), detail.into())
}

fn record(
    path: &PathBuf,
    max_seconds: u32,
    stop_rx: &Receiver<Stop>,
    events: &Sender<TuiEvent>,
) -> Result<(), Failure> {
    let file = File::create(path).map_err(|error| failure("failed", error.to_string()))?;
    let mut writer = BufWriter::new(file);
    writer
        .write_all(&[0u8; HEADER_BYTES as usize])
        .map_err(|error| failure("failed", error.to_string()))?;

    let mut source = source::open()?;
    let id = path.to_string_lossy().into_owned();
    let _ = events.send(TuiEvent::VoiceStarted {
        recorder: source.name(),
        path: id.clone(),
    });

    let started = Instant::now();
    let limit = Duration::from_secs(u64::from(max_seconds));
    let mut samples: u64 = 0;
    let mut peak: i32 = 0;
    let mut window_sum: f64 = 0.0;
    let mut window_len: usize = 0;
    let mut window_bytes: Vec<u8> = Vec::with_capacity(LEVEL_WINDOW * 2);
    let mut finish = true;
    let mut finish_by: Option<Instant> = None;

    loop {
        match stop_rx.try_recv() {
            Ok(Stop::Finish) => {
                finish_by.get_or_insert_with(|| Instant::now() + TAIL);
            }
            Ok(Stop::Cancel) => {
                finish = false;
                break;
            }
            Err(mpsc::TryRecvError::Disconnected) if finish_by.is_none() => {
                finish = false;
                break;
            }
            Err(_) => {}
        }
        if finish_by.is_some_and(|deadline| Instant::now() >= deadline) {
            break;
        }
        if started.elapsed() >= limit {
            break;
        }
        let wait = if finish_by.is_some() {
            Duration::from_millis(20)
        } else {
            Duration::from_millis(100)
        };
        let chunk = match source.next(wait) {
            Ok(Some(chunk)) => chunk,
            Ok(None) => continue,
            Err(error) => {
                if samples > 0 {
                    break;
                }
                return Err(error);
            }
        };
        for sample in chunk {
            let bytes = sample.to_le_bytes();
            writer
                .write_all(&bytes)
                .map_err(|error| failure("failed", error.to_string()))?;
            window_bytes.extend_from_slice(&bytes);
            samples += 1;
            peak = peak.max(i32::from(sample).abs());
            window_sum += f64::from(sample) * f64::from(sample);
            window_len += 1;
            if window_len == LEVEL_WINDOW {
                let _ = events.send(TuiEvent::VoiceLevel {
                    level: level_from_rms((window_sum / window_len as f64).sqrt()),
                    audio: base64(&window_bytes),
                    path: id.clone(),
                });
                window_sum = 0.0;
                window_len = 0;
                window_bytes.clear();
            }
        }
    }

    drop(source);
    if !finish {
        drop(writer);
        let _ = fs::remove_file(path);
        return Ok(());
    }
    if stop_rx.try_iter().any(|stop| matches!(stop, Stop::Cancel)) {
        drop(writer);
        let _ = fs::remove_file(path);
        return Ok(());
    }

    let data_bytes = samples * 2;
    let mut file = writer
        .into_inner()
        .map_err(|error| failure("failed", error.to_string()))?;
    file.seek(SeekFrom::Start(0))
        .and_then(|_| file.write_all(&wav_header(data_bytes as u32)))
        .and_then(|_| file.flush())
        .map_err(|error| failure("failed", error.to_string()))?;
    drop(file);

    if samples == 0 {
        return Err(failure("noMicrophone", ""));
    }
    if peak == 0 {
        return Err(failure("silent", ""));
    }
    let _ = events.send(TuiEvent::VoiceDone {
        path: path.to_string_lossy().into_owned(),
        seconds: samples as f64 / f64::from(SAMPLE_RATE),
    });
    Ok(())
}

fn base64(bytes: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let value = (u32::from(chunk[0]) << 16)
            | (u32::from(*chunk.get(1).unwrap_or(&0)) << 8)
            | u32::from(*chunk.get(2).unwrap_or(&0));
        out.push(TABLE[(value >> 18) as usize & 63] as char);
        out.push(TABLE[(value >> 12) as usize & 63] as char);
        out.push(if chunk.len() > 1 { TABLE[(value >> 6) as usize & 63] as char } else { '=' });
        out.push(if chunk.len() > 2 { TABLE[value as usize & 63] as char } else { '=' });
    }
    out
}

fn level_from_rms(rms: f64) -> u8 {
    if rms <= 0.0 {
        return 0;
    }
    let db = 20.0 * (rms / 32768.0).log10();
    (((db + 60.0) / 60.0).clamp(0.0, 1.0) * 100.0).round() as u8
}

fn wav_header(data_bytes: u32) -> [u8; HEADER_BYTES as usize] {
    let mut header = [0u8; HEADER_BYTES as usize];
    let byte_rate = SAMPLE_RATE * 2;
    header[0..4].copy_from_slice(b"RIFF");
    header[4..8].copy_from_slice(&(36 + data_bytes).to_le_bytes());
    header[8..12].copy_from_slice(b"WAVE");
    header[12..16].copy_from_slice(b"fmt ");
    header[16..20].copy_from_slice(&16u32.to_le_bytes());
    header[20..22].copy_from_slice(&1u16.to_le_bytes());
    header[22..24].copy_from_slice(&1u16.to_le_bytes());
    header[24..28].copy_from_slice(&SAMPLE_RATE.to_le_bytes());
    header[28..32].copy_from_slice(&byte_rate.to_le_bytes());
    header[32..34].copy_from_slice(&2u16.to_le_bytes());
    header[34..36].copy_from_slice(&16u16.to_le_bytes());
    header[36..40].copy_from_slice(b"data");
    header[40..44].copy_from_slice(&data_bytes.to_le_bytes());
    header
}

#[cfg(not(any(target_os = "macos", windows)))]
mod source {
    use super::*;
    use std::io::Read;
    use std::process::{Child, Command, Stdio};

    const RECORDERS: &[(&str, &[&str], bool)] = &[
        (
            "pw-record",
            &["--raw", "--rate", "16000", "--channels", "1", "--format", "s16", "-"],
            false,
        ),
        (
            "pw-record",
            &["--rate", "16000", "--channels", "1", "--format", "s16", "-"],
            true,
        ),
        (
            "arecord",
            &["-q", "-t", "raw", "-f", "S16_LE", "-r", "16000", "-c", "1"],
            false,
        ),
        (
            "parecord",
            &["--raw", "--rate=16000", "--channels=1", "--format=s16le"],
            false,
        ),
    ];
    const FIRST_AUDIO: Duration = Duration::from_millis(2000);

    pub struct Source {
        name: &'static str,
        child: Child,
        pending: Option<Vec<i16>>,
        chunks: Receiver<Vec<i16>>,
    }

    impl Source {
        pub fn name(&self) -> String {
            self.name.to_string()
        }

        pub fn next(&mut self, wait: Duration) -> Result<Option<Vec<i16>>, Failure> {
            if let Some(chunk) = self.pending.take() {
                return Ok(Some(chunk));
            }
            match self.chunks.recv_timeout(wait) {
                Ok(chunk) => Ok(Some(chunk)),
                Err(RecvTimeoutError::Timeout) => Ok(None),
                Err(RecvTimeoutError::Disconnected) => Err(failure("noMicrophone", "")),
            }
        }
    }

    impl Drop for Source {
        fn drop(&mut self) {
            let _ = self.child.kill();
            let _ = self.child.wait();
        }
    }

    fn find(program: &str) -> Option<PathBuf> {
        let paths = std::env::var_os("PATH")?;
        std::env::split_paths(&paths)
            .chain(["/usr/bin", "/bin", "/usr/local/bin"].iter().map(PathBuf::from))
            .map(|dir| dir.join(program))
            .find(|candidate| {
                use std::os::unix::fs::PermissionsExt;
                fs::metadata(candidate)
                    .map(|meta| meta.is_file() && meta.permissions().mode() & 0o111 != 0)
                    .unwrap_or(false)
            })
    }

    pub fn probe() -> Result<String, Failure> {
        RECORDERS
            .iter()
            .find(|(name, _, _)| find(name).is_some())
            .map(|(name, _, _)| name.to_string())
            .ok_or_else(|| failure("noRecorder", ""))
    }

    pub fn open() -> Result<Source, Failure> {
        let mut last = None;
        for (name, args, wav) in RECORDERS {
            let Some(program) = find(name) else { continue };
            match start(name, &program, args, *wav) {
                Ok(source) => return Ok(source),
                Err(error) => last = Some(error),
            }
        }
        Err(last.unwrap_or_else(|| failure("noRecorder", "")))
    }

    fn start(
        name: &'static str,
        program: &PathBuf,
        args: &[&str],
        wav: bool,
    ) -> Result<Source, Failure> {
        let mut child = Command::new(program)
            .args(args)
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|error| failure("failed", error.to_string()))?;
        let mut stdout = child.stdout.take().expect("piped stdout");
        let mut stderr = child.stderr.take().expect("piped stderr");
        let (tx, rx) = mpsc::channel::<Vec<i16>>();
        thread::spawn(move || {
            let mut buffer = [0u8; 3200];
            let mut carry: Option<u8> = None;
            let mut header: Option<Vec<u8>> = wav.then(Vec::new);
            loop {
                let read = match stdout.read(&mut buffer) {
                    Ok(0) | Err(_) => break,
                    Ok(read) => read,
                };
                let mut bytes = Vec::with_capacity(read + 1);
                if let Some(seen) = header.as_mut() {
                    seen.extend_from_slice(&buffer[..read]);
                    match wav_data_offset(seen) {
                        Some(offset) => {
                            bytes.extend_from_slice(&seen[offset..]);
                            header = None;
                        }
                        None if seen.len() > 65_536 => break,
                        None => continue,
                    }
                } else {
                    if let Some(byte) = carry.take() {
                        bytes.push(byte);
                    }
                    bytes.extend_from_slice(&buffer[..read]);
                }
                if bytes.len() % 2 == 1 {
                    carry = bytes.pop();
                }
                let samples = bytes
                    .chunks_exact(2)
                    .map(|pair| i16::from_le_bytes([pair[0], pair[1]]))
                    .collect();
                if tx.send(samples).is_err() {
                    break;
                }
            }
        });
        let (err_tx, err_rx) = mpsc::channel::<String>();
        thread::spawn(move || {
            let mut text = String::new();
            let _ = stderr.read_to_string(&mut text);
            let _ = err_tx.send(text);
        });

        let deadline = Instant::now() + FIRST_AUDIO;
        let mut pending = Vec::new();
        while Instant::now() < deadline {
            match rx.recv_timeout(Duration::from_millis(50)) {
                Ok(chunk) => {
                    pending.extend(chunk);
                    if pending.len() >= 160 {
                        break;
                    }
                }
                Err(RecvTimeoutError::Timeout) => {}
                Err(RecvTimeoutError::Disconnected) => break,
            }
            if let Ok(Some(_)) = child.try_wait() {
                break;
            }
        }
        if pending.is_empty() {
            let exited = matches!(child.try_wait(), Ok(Some(_)));
            if !exited {
                let _ = child.kill();
            }
            let text = err_rx
                .recv_timeout(Duration::from_millis(200))
                .unwrap_or_default();
            let _ = child.wait();
            return Err(if exited {
                classify(&text)
            } else {
                failure("noMicrophone", "")
            });
        }
        Ok(Source {
            name,
            child,
            pending: (!pending.is_empty()).then_some(pending),
            chunks: rx,
        })
    }

    pub(super) fn wav_data_offset(bytes: &[u8]) -> Option<usize> {
        if bytes.len() < 12 {
            return None;
        }
        if &bytes[0..4] != b"RIFF" || &bytes[8..12] != b"WAVE" {
            return Some(0);
        }
        let mut offset = 12;
        while offset + 8 <= bytes.len() {
            let size = u32::from_le_bytes([
                bytes[offset + 4],
                bytes[offset + 5],
                bytes[offset + 6],
                bytes[offset + 7],
            ]) as usize;
            if &bytes[offset..offset + 4] == b"data" {
                return Some(offset + 8);
            }
            offset = offset.checked_add(8 + size + (size % 2))?;
        }
        None
    }

    fn classify(stderr: &str) -> Failure {
        let text = stderr.to_lowercase();
        let detail = stderr.lines().next().unwrap_or("").trim().to_string();
        if text.contains("permission denied") || text.contains("access denied") {
            failure("denied", detail)
        } else if text.contains("no such")
            || text.contains("no target")
            || text.contains("no source")
            || text.contains("no device")
            || text.contains("connection refused")
            || text.contains("connection failure")
            || text.contains("host is down")
            || text.contains("audio open error")
        {
            failure("noMicrophone", detail)
        } else {
            failure("failed", detail)
        }
    }
}

#[cfg(any(target_os = "macos", windows))]
mod source {
    use super::*;
    use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
    use cpal::{ErrorKind, FromSample, Sample, SampleFormat, SizedSample, Stream};

    pub struct Source {
        _stream: Stream,
        chunks: Receiver<Result<Vec<f32>, Failure>>,
        resampler: Resampler,
    }

    impl Source {
        pub fn name(&self) -> String {
            String::new()
        }

        pub fn next(&mut self, wait: Duration) -> Result<Option<Vec<i16>>, Failure> {
            match self.chunks.recv_timeout(wait) {
                Ok(Ok(chunk)) => Ok(Some(self.resampler.push(&chunk))),
                Ok(Err(error)) => Err(error),
                Err(RecvTimeoutError::Timeout) => Ok(None),
                Err(RecvTimeoutError::Disconnected) => Err(failure("noMicrophone", "")),
            }
        }
    }

    struct Resampler {
        step: f64,
        position: f64,
        previous: f32,
        sum: f32,
        count: u32,
    }

    impl Resampler {
        fn new(rate: u32) -> Self {
            Self {
                step: f64::from(rate) / f64::from(SAMPLE_RATE),
                position: 0.0,
                previous: 0.0,
                sum: 0.0,
                count: 0,
            }
        }

        fn push(&mut self, input: &[f32]) -> Vec<i16> {
            let mut output = Vec::with_capacity((input.len() as f64 / self.step) as usize + 2);
            if self.step >= 1.0 {
                for value in input {
                    self.sum += *value;
                    self.count += 1;
                    self.position += 1.0;
                    if self.position >= self.step {
                        output.push(to_i16(self.sum / self.count as f32));
                        self.position -= self.step;
                        self.sum = 0.0;
                        self.count = 0;
                    }
                }
                return output;
            }
            let length = input.len() as f64;
            while self.position < length {
                let index = self.position.floor() as usize;
                let fraction = (self.position - index as f64) as f32;
                let left = if index == 0 { self.previous } else { input[index - 1] };
                let right = input[index];
                output.push(to_i16(left + (right - left) * fraction));
                self.position += self.step;
            }
            self.position -= length;
            if let Some(last) = input.last() {
                self.previous = *last;
            }
            output
        }
    }

    fn to_i16(value: f32) -> i16 {
        (value.clamp(-1.0, 1.0) * 32767.0).round() as i16
    }

    fn map_error(error: cpal::Error) -> Failure {
        match error.kind() {
            ErrorKind::PermissionDenied => failure("denied", error.to_string()),
            ErrorKind::DeviceNotAvailable | ErrorKind::HostUnavailable => {
                failure("noMicrophone", error.to_string())
            }
            _ => failure("failed", error.to_string()),
        }
    }

    fn build<T>(
        device: &cpal::Device,
        config: cpal::StreamConfig,
        channels: usize,
        tx: Sender<Result<Vec<f32>, Failure>>,
    ) -> Result<Stream, Failure>
    where
        T: SizedSample,
        f32: FromSample<T>,
    {
        let errors = tx.clone();
        device
            .build_input_stream::<T, _, _>(
                config,
                move |data: &[T], _: &cpal::InputCallbackInfo| {
                    let mono = data
                        .chunks(channels.max(1))
                        .map(|frame| {
                            frame.iter().map(|value| f32::from_sample(*value)).sum::<f32>()
                                / frame.len() as f32
                        })
                        .collect();
                    let _ = tx.send(Ok(mono));
                },
                move |error: cpal::Error| {
                    if !matches!(error.kind(), ErrorKind::Xrun | ErrorKind::DeviceChanged) {
                        let _ = errors.send(Err(map_error(error)));
                    }
                },
                None,
            )
            .map_err(map_error)
    }

    fn device() -> Result<cpal::Device, Failure> {
        cpal::default_host()
            .default_input_device()
            .ok_or_else(|| failure("noMicrophone", ""))
    }

    pub fn probe() -> Result<String, Failure> {
        let source = open()?;
        thread::sleep(Duration::from_millis(250));
        drop(source);
        Ok(String::new())
    }

    pub fn open() -> Result<Source, Failure> {
        let device = device()?;
        let supported = device.default_input_config().map_err(map_error)?;
        let rate = supported.sample_rate();
        let channels = usize::from(supported.channels());
        let format = supported.sample_format();
        let config: cpal::StreamConfig = supported.into();
        let (tx, rx) = mpsc::channel();
        let stream = match format {
            SampleFormat::F32 => build::<f32>(&device, config, channels, tx),
            SampleFormat::I16 => build::<i16>(&device, config, channels, tx),
            SampleFormat::I32 => build::<i32>(&device, config, channels, tx),
            SampleFormat::U16 => build::<u16>(&device, config, channels, tx),
            SampleFormat::I8 => build::<i8>(&device, config, channels, tx),
            SampleFormat::U8 => build::<u8>(&device, config, channels, tx),
            SampleFormat::F64 => build::<f64>(&device, config, channels, tx),
            other => Err(failure("failed", format!("{other}"))),
        }?;
        stream.play().map_err(map_error)?;
        Ok(Source {
            _stream: stream,
            chunks: rx,
            resampler: Resampler::new(rate),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn header_describes_sixteen_khz_mono_pcm() {
        let header = wav_header(32_000);
        assert_eq!(&header[0..4], b"RIFF");
        assert_eq!(u32::from_le_bytes(header[24..28].try_into().unwrap()), 16_000);
        assert_eq!(u16::from_le_bytes(header[22..24].try_into().unwrap()), 1);
        assert_eq!(u32::from_le_bytes(header[40..44].try_into().unwrap()), 32_000);
    }

    #[test]
    fn base64_matches_the_standard_alphabet() {
        assert_eq!(base64(b""), "");
        assert_eq!(base64(b"f"), "Zg==");
        assert_eq!(base64(b"fo"), "Zm8=");
        assert_eq!(base64(b"foobar"), "Zm9vYmFy");
    }

    #[cfg(not(any(target_os = "macos", windows)))]
    #[test]
    fn streamed_wav_header_is_skipped_to_the_samples() {
        let mut bytes = wav_header(0).to_vec();
        bytes.extend_from_slice(&[1, 2, 3, 4]);
        assert_eq!(source::wav_data_offset(&bytes), Some(44));
        let mut with_list = b"RIFF\0\0\0\0WAVEfmt \x10\0\0\0".to_vec();
        with_list.extend_from_slice(&[0u8; 16]);
        with_list.extend_from_slice(b"LIST\x04\0\0\0abcd");
        with_list.extend_from_slice(b"data\xff\xff\xff\xff");
        assert_eq!(source::wav_data_offset(&with_list), Some(with_list.len()));
        assert_eq!(source::wav_data_offset(b"RIFF\0\0\0\0WAVEfmt "), None);
    }

    #[test]
    fn level_scales_from_silence_to_full() {
        assert_eq!(level_from_rms(0.0), 0);
        assert_eq!(level_from_rms(32768.0), 100);
        assert!(level_from_rms(300.0) < level_from_rms(3000.0));
    }
}
