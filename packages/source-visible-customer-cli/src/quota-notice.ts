import type { PlanOffer } from './api/contracts.js';
import { isPlanRequiredError, isQuotaExceededError, ServerApiError } from './api/http.js';
import { upgradePitchLines } from './upgrade-pitch.js';
import { USAGE_WINDOWS, formatUtcMinute, usageWindowLabel } from './usage.js';

export interface QuotaNotice {
  title: string;
  body: string;
  checkoutUrl?: string;
}

export interface QuotaNoticeOptions {
  enterOpensCheckout?: boolean;
  now?: Date;
}









export function buildQuotaNotice(error: unknown, options: QuotaNoticeOptions = {}): QuotaNotice | null {
  if (!(error instanceof ServerApiError) || !isQuotaExceededError(error)) {
    return null;
  }
  const label = usageWindowLabel(String(error.details.window ?? ''));


  const inSentence = label.toLowerCase();
  const resetsAt = error.details.resetsAt ?? null;
  const reset = resetsAt ? formatUtcMinute(resetsAt) : '';
  const knownReset = reset && reset !== 'unknown' ? reset : '';
  if (error.details.autoAvailable) {
    return {
      title: 'Usage limit reached',
      body: [
        knownReset
          ? `You've used your monthly allowance. Auto options in /model still work on a limited extra allowance until it runs out or your plan renews at ${knownReset}.`
          : "You've used your monthly allowance. Auto options in /model still work on a limited extra allowance until it runs out or your plan renews.",
        'Run /usage for details.',
      ].join('\n'),
    };
  }
  const plans = error.details.plans ?? [];
  if (error.details.upgradeUrl && plans.length) {
    return error.details.plan === 'free'
      ? freeLimitNotice(plans, error.details.featuredModels ?? [], options)
      : paidLimitNotice(error, plans, options);
  }
  const lines: string[] = [];
  if (label) {
    lines.push(
      knownReset
        ? `You've used your ${inSentence} limit. It resets at ${knownReset}.`
        : `You've used your ${inSentence} limit.`,
    );
  } else {


    lines.push(firstMessageLine(error));
  }
  if (error.details.freeResetAvailable) {
    lines.push('You have a free reset this month. Run /usage reset to use it now.');
  }
  if (error.details.upgradeUrl && error.details.plan === 'free') {
    lines.push('', ...upgradePitchLines(error.details.upgradeUrl, error.details.firstMonthOffer === true), '');
  } else if (error.details.upgradeUrl) {
    lines.push(`Upgrade for more usage at ${error.details.upgradeUrl}`);
  }
  lines.push(
    label
      ? `Run /usage to see your ${otherWindowNames(label)} windows.`
      : 'Run /usage to see your remaining usage.',
  );
  return { title: 'Usage limit reached', body: lines.join('\n') };
}

function planRows(plans: PlanOffer[]): string[] {
  const price = (row: PlanOffer) =>
    row.firstPrice === undefined ? `$${row.price}` : `$${row.firstPrice} (was $${row.price})`;
  const nameWidth = Math.max(...plans.map((row) => row.name.length));
  const priceWidth = Math.max(...plans.map((row) => price(row).length));
  return [
    '```',
    ...plans.map((row) =>
      [
        row.name.padEnd(nameWidth),
        price(row).padEnd(priceWidth),
        `${row.usage}× usage${row.plan === 'plus' && row.firstPrice !== undefined ? '   ← best offer' : ''}`,
      ].join('   '),
    ),
    '```',
  ];
}

function freeLimitNotice(plans: PlanOffer[], models: string[], options: QuotaNoticeOptions): QuotaNotice {
  const pick = plans.find((row) => row.plan === 'plus') ?? plans[0]!;
  const price = `$${pick.firstPrice ?? pick.price}`;
  const half = Math.ceil(models.length / 2);
  return {
    title: 'Usage limit reached',
    checkoutUrl: pick.url,
    body: [
      '**Your task is paused, not lost.** Upgrade and pick up right here.',
      '',
      ...planRows(plans),
      ...(plans.some((row) => row.firstPrice !== undefined)
        ? ['Prices marked "was" are 50% off your first payment.']
        : []),
      ...(models.length
        ? [
            '',
            '**All frontier models on every plan**',
            ...[models.slice(0, half), models.slice(half)]
              .filter((group) => group.length)
              .map((group) => group.join(' · ')),
          ]
        : []),
      '',
      ...(options.enterOpensCheckout
        ? [`**Press Enter to get ${pick.name} for ${price} and finish this task.**`, pick.url]
        : [`**Get ${pick.name} for ${price}:** ${pick.url}`]),
      'Run /usage to see when your usage comes back.',
    ].join('\n'),
  };
}

function paidLimitNotice(error: ServerApiError, plans: PlanOffer[], options: QuotaNoticeOptions): QuotaNotice {
  const { plan, planUsage, resetsAt, freeResetAvailable, dashboardUrl, upgradeUrl } = error.details;
  const name = plan ? plan.charAt(0).toUpperCase() + plan.slice(1) : 'your plan';
  const back = resetsAt ? localResetTime(resetsAt, options.now ?? new Date()) : '';
  return {
    title: 'Usage limit reached',
    body: [
      `**You're on ${name}${planUsage ? ` (${planUsage}×)` : ''}.**${back ? ` Your usage comes back at ${back}.` : ''}`,
      '',
      ...(freeResetAvailable
        ? ['Keep going now: run /usage reset', 'One-click reset, included in your plan.', '']
        : []),
      'Or stop running out:',
      ...planRows(plans),
      ...(plans.some((row) => row.firstPrice !== undefined)
        ? ['Prices marked "was" are 50% off your first payment.']
        : []),
      `Change plan at ${dashboardUrl ?? upgradeUrl}`,
    ].join('\n'),
  };
}

function localResetTime(resetsAt: string, now: Date): string {
  const at = new Date(resetsAt);
  if (!Number.isFinite(at.getTime())) return '';
  const sameDay = at.toDateString() === now.toDateString();
  return new Intl.DateTimeFormat(undefined, {
    ...(sameDay ? {} : { month: 'short', day: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  }).format(at);
}

export function buildPlanRequiredNotice(error: unknown): QuotaNotice | null {
  if (!(error instanceof ServerApiError) || !isPlanRequiredError(error)) {
    return null;
  }
  const { upgradeUrl, plan, modelLabel, firstMonthOffer } = error.details;
  if (upgradeUrl && plan === 'free') {
    return buildModelUpgradeNotice(modelLabel || 'This model', upgradeUrl, firstMonthOffer === true, 'Or switch models with /model.');
  }
  return {
    title: 'Paid plan model',
    body: firstMessageLine(error).replace(/\.\s+(?=Upgrade at )/, '.\n'),
  };
}

export function buildModelUpgradeNotice(
  modelName: string,
  upgradeUrl: string,
  firstMonthOffer: boolean,
  closingLine?: string,
): QuotaNotice {
  return {
    title: 'Paid plan model',
    body: [
      `${modelName} is available on the paid plans.`,
      '',
      ...upgradePitchLines(upgradeUrl, firstMonthOffer),
      ...(closingLine ? ['', closingLine] : []),
    ].join('\n'),
  };
}

export function buildRefusalNotice(error: unknown, options: QuotaNoticeOptions = {}): QuotaNotice | null {
  return buildPlanRequiredNotice(error) ?? buildQuotaNotice(error, options);
}


function otherWindowNames(usedLabel: string): string {
  const names = USAGE_WINDOWS.map(([name]) => name)
    .filter((name) => name !== usedLabel)
    .map((name) => name.toLowerCase());
  return names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
    : (names[0] ?? '');
}


function firstMessageLine(error: ServerApiError): string {
  return String(error.message ?? '').split('\n')[0]?.trim() || 'Usage limit reached.';
}
