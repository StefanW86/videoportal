export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];

/** `1,25×` */
export const formatRate = (rate: number) => `${String(rate).replace('.', ',')}×`;
