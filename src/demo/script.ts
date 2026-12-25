/**
 * The example conversations. Everything here is illustrative and is labelled as such
 * on the page. The businesses are invented. Tokens in {braces} become live-bound spans:
 *   {name}  the visitor's name as typed      {greet} name, or "there"
 *   {from}  name, or "New lead"              {area}  area, or "your area"
 *   {who}   name, or "the lead"              {c}     ", name", or nothing
 * {agent}, {org}, {topic} and {booked} are filled from the vertical before binding.
 */
export type Intent = "estate" | "clinic" | "home";
export type Who = "lead" | "agent" | "card";

export interface Vertical {
  agent: string;
  org: string;
  /** whether the area field matters for this business */
  area: boolean;
  subject: string;
  topic: string;
  booked: string;
}

export const VERTICALS: Record<Intent, Vertical> = {
  estate: {
    agent: "Jordan",
    org: "Reid Homes",
    area: true,
    subject: "Buying in {area}",
    topic: "Buying a home in {area}",
    booked: "Call booked",
  },
  clinic: {
    agent: "Maya",
    org: "Northside Clinic",
    area: false,
    subject: "A routine check-up",
    topic: "Routine check-up",
    booked: "Check-up booked",
  },
  home: {
    agent: "Sam",
    org: "Oakline Repairs",
    area: true,
    subject: "A leaking tap in {area}",
    topic: "Leaking kitchen tap, {area}",
    booked: "Visit booked",
  },
};

export interface LetterDef {
  id: string;
  who: Who;
  time: string;
  /** "Re:" in front of the subject */
  re: boolean;
  body: Record<Intent, string>;
}

const sign = `<p class="sig">{agent}<span>{org}</span></p>`;
const leadSign = `<p class="sig sig--lead">{from}</p>`;
const hi = `<p>Hi {greet},</p>`;
const same = (s: string) => ({ estate: s, clinic: s, home: s }) as Record<Intent, string>;
const agent = (b: Record<Intent, string>) =>
  ({ estate: hi + b.estate + sign, clinic: hi + b.clinic + sign, home: hi + b.home + sign }) as Record<Intent, string>;
const lead = (b: Record<Intent, string>) =>
  ({ estate: b.estate + leadSign, clinic: b.clinic + leadSign, home: b.home + leadSign }) as Record<Intent, string>;

export const LETTERS: Record<string, LetterDef> = {
  message: {
    id: "message",
    who: "lead",
    time: "11:47 pm",
    re: false,
    body: lead({
      estate: `<p>Hi,</p><p>I’m interested in buying a home in {area}. Could someone get back to me?</p>`,
      clinic: `<p>Hi,</p><p>I’d like to book a routine check-up. Do you have anything coming up?</p>`,
      home: `<p>Hi,</p><p>My kitchen tap has started leaking and I’m in {area}. Could someone come and take a look?</p>`,
    }),
  },
  reply: {
    id: "reply",
    who: "agent",
    time: "11:47 pm",
    re: true,
    body: agent({
      estate: `<p>Thanks for getting in touch about buying in {area}. So I can help properly, two quick questions: roughly what budget are you working with, and when are you hoping to move?</p>`,
      clinic: `<p>Thanks for getting in touch about a routine check-up. Two quick questions so we can find the right time: are you a new or returning patient, and do mornings or afternoons usually suit you better?</p>`,
      home: `<p>Thanks for getting in touch. We cover {area}. Two quick questions: is it a slow drip or a steady leak, and are weekdays or weekends better for a visit?</p>`,
    }),
  },
  f1: {
    id: "f1",
    who: "agent",
    time: "2 days later",
    re: true,
    body: agent({
      estate: `<p>Just making sure my last email reached you. If it’s easier, tell me what matters most in a home in {area} and I’ll take it from there.</p>`,
      clinic: `<p>Just making sure my last email reached you. If it’s easier, reply with a day that suits you and I’ll find a time.</p>`,
      home: `<p>Just making sure my last email reached you. If it’s easier, reply with a day that suits you and we’ll find a time.</p>`,
    }),
  },
  f2: {
    id: "f2",
    who: "agent",
    time: "5 days later",
    re: true,
    body: agent({
      estate: `<p>Would a short call help? You can pick a time that suits you here: <span class="fake-link">Choose a time</span>.</p>`,
      clinic: `<p>If it helps, you can pick a check-up time that suits you here: <span class="fake-link">Choose a time</span>.</p>`,
      home: `<p>If it helps, you can pick a visit time that suits you here: <span class="fake-link">Choose a time</span>.</p>`,
    }),
  },
  f3: {
    id: "f3",
    who: "agent",
    time: "9 days later",
    re: true,
    body: agent({
      estate: `<p>I’ll leave it with you for now. Whenever you’re ready to talk about {area} again, just reply to this email.</p>`,
      clinic: `<p>I’ll leave it with you for now. Whenever you’d like to book your check-up, just reply to this email.</p>`,
      home: `<p>I’ll leave it with you for now. If the tap needs looking at later, just reply to this email.</p>`,
    }),
  },
  answer: {
    id: "answer",
    who: "lead",
    time: "8:12 am",
    re: true,
    body: lead({
      estate: `<p>Hi {agent},</p><p>Around $450k, and we’re hoping to move by spring.</p>`,
      clinic: `<p>Hi {agent},</p><p>I’m a new patient, and mornings are best for me.</p>`,
      home: `<p>Hi {agent},</p><p>It’s a slow drip for now. Weekdays are fine.</p>`,
    }),
  },
  offer: {
    id: "offer",
    who: "agent",
    time: "8:12 am",
    re: true,
    body: {
      estate: `<p>Thanks{c}, that’s really helpful. Spring gives us good time to find the right place in {area}.</p><p>Would Thursday at 10:30 am work for a short call to talk it through?</p>${sign}`,
      clinic: `<p>Thanks{c}, and welcome. We have a morning slot for a routine check-up on Thursday at 10:30 am.</p><p>Would that work for you?</p>${sign}`,
      home: `<p>Thanks{c}, that helps. We can send someone to you in {area} on Thursday at 10:30 am.</p><p>Would that work?</p>${sign}`,
    },
  },
  accept: {
    id: "accept",
    who: "lead",
    time: "8:20 am",
    re: true,
    body: lead(same(`<p>Thursday at 10:30 works. Thanks!</p>`)),
  },
  booked: {
    id: "booked",
    who: "card",
    time: "8:20 am",
    re: false,
    body: same(`<p class="card__title">{booked}</p>
       <p class="card__when">Thursday, 10:30 am <span>(example)</span></p>
       <dl class="card__meta">
         <div><dt>With</dt><dd>{agent}, {org}</dd></div>
         <div><dt>Lead</dt><dd>{from}</dd></div>
         <div><dt>About</dt><dd>{topic}</dd></div>
       </dl>
       <p class="card__note">Follow-ups stopped when {who} replied.</p>`),
  },
};

export const FOLLOW_UPS = ["f1", "f2", "f3"] as const;
export const NEXT_GAP = ["2 days", "3 days", "4 days"]; // wait before f1, f2, f3 (days 2, 5, 9)
