export const UPGRADE_PITCH_POINTS = [
  'Frontier models with the deepest reasoning and accuracy',
  'Generous limits for all-day work',
  'A free usage reset every month on Plus and Pro',
] as const;

export function upgradePitchLine(upgradeUrl: string, firstMonthOffer: boolean): string {
  return firstMonthOffer
    ? `**SAVE 50%** on your first month of Plus or Pro: ${upgradeUrl}`
    : `**Upgrade to Plus or Pro:** ${upgradeUrl}`;
}

export function upgradePitchLines(upgradeUrl: string, firstMonthOffer: boolean): string[] {
  return [
    '**Upgrade to Plus or Pro:**',
    ...UPGRADE_PITCH_POINTS.map((point) => `- ${point}`),
    firstMonthOffer ? `**SAVE 50%** on your first month: ${upgradeUrl}` : `See the plans at ${upgradeUrl}`,
  ];
}
