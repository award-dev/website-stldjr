import { business } from "./site";

/** The name as written in the carrier registration: "and", not "&" (owner's request, 2026-12-23). */
const NAME = business.name.replace("&", "and");

/**
 * What the text-message tick box says, and the matching privacy paragraph. Phone carriers check this wording (and
 * the box: separate, not ticked in advance, not required) before the business may text customers, so change it only
 * along with its carrier registration. Same wording as consentWording() and privacyWording() in
 * elward-command-center/lib/texting.ts.
 */
export const TEXT_CONSENT = `I agree to get text messages from ${NAME} about my request, appointments and service. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help.`;

export const TEXT_PRIVACY = `Text messages: if you agree to get texts from ${NAME}, we use your mobile number only to text you about your request, appointments and service. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. We do not share or sell mobile numbers or text message consent to third parties or affiliates for marketing.`;
