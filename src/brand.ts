/** Brand tokens shared by CSS-in-JS bits and the 3D scene. */
export const COLOR = {
  forest: 0x0f3d2e,
  ink: 0x0b241c,
  paper: 0xf3f0e6,
  lamp: 0xffc58a,
  moss: 0x7fa08c,
} as const;

export const BOOKING_URL = "https://cal.id/utkarsh-mallik/lead-appointment-booking";

/**
 * Logo geometry, in logo units (y up, origin bottom-left of the stem).
 * Stem: 3 × 12 rectangle. Gap: 0.45. Bowl: 7 tall, flat left edge,
 * semicircular right end, with a circular hole concentric to that end.
 */
export const LOGO = {
  stemW: 3,
  stemH: 12,
  gap: 0.45,
  bowlH: 7,
  bowlR: 3.5,
  holeR: 1.75,
  /** x of the bowl's semicircle centre (and the hole centre) */
  get cx() {
    return 6.7;
  },
  get bowlX() {
    return this.stemW + this.gap;
  },
  get width() {
    return this.cx + this.bowlR;
  },
};
