import { business } from "./site";

/**
 * What the text-message tick box says. Phone carriers check this wording (and the box: separate, not ticked in
 * advance, not required) before the business may text customers, so change it only along with its carrier
 * registration. Same wording as consentWording() in elward-command-center/lib/texting.ts.
 */
export const TEXT_CONSENT = `I agree to get text messages from ${business.name} about my request, appointments and service. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help.`;
