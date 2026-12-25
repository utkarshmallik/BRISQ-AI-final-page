/**
 * Example leads for the dashboard. Every name, business, time and detail here is made up
 * and the section is labelled "Example data". No lead sources: those aren't confirmed yet.
 */
export type Status = "needs" | "following" | "booked";
export type Kind = "Real estate" | "Clinic" | "Home services";

export interface Lead {
  id: string;
  name: string;
  kind: Kind;
  about: string;
  status: Status;
  /** last activity, shown in the list */
  last: string;
  /** what happens next, shown in the list */
  next: string;
  /** the lead's story, oldest first */
  timeline: { what: string; when: string }[];
}

export const STATUS_LABEL: Record<Status, string> = {
  needs: "Needs you",
  following: "Following up",
  booked: "Booked",
};

const msg = (when: string) => ({ what: "Message received", when });
const reply = (when: string) => ({ what: "Reply sent with two questions", when });
const fu = (n: number, when: string) => ({ what: `Follow-up ${n} sent`, when });

export const LEADS: Lead[] = [
  {
    id: "l1", name: "Sarah Chen", kind: "Real estate", about: "Buying a 3-bed in Austin", status: "following",
    last: "Follow-up 2, today", next: "Follow-up 3 in 4 days",
    timeline: [msg("Mon, 11:47 pm"), reply("Mon, 11:47 pm"), fu(1, "Wed, 9:00 am"), fu(2, "Today, 9:00 am")],
  },
  {
    id: "l2", name: "Marcus Hill", kind: "Clinic", about: "Routine check-up", status: "booked",
    last: "Booked, yesterday", next: "Check-up Thu, 10:30 am",
    timeline: [msg("Tue, 7:12 pm"), reply("Tue, 7:12 pm"), { what: "Answered both questions", when: "Tue, 8:03 pm" }, { what: "Accepted Thursday, 10:30 am", when: "Yesterday, 8:20 am" }],
  },
  {
    id: "l3", name: "Priya Nair", kind: "Real estate", about: "Selling a condo in Denver", status: "needs",
    last: "Replied, 12 min ago", next: "Has a question for you",
    timeline: [msg("Today, 6:40 am"), reply("Today, 6:40 am"), { what: "Replied with a question for you", when: "12 min ago" }],
  },
  {
    id: "l4", name: "Tom Becker", kind: "Home services", about: "Leaking kitchen tap", status: "booked",
    last: "Booked, today", next: "Visit Wed, 9:00 am",
    timeline: [msg("Sun, 10:05 pm"), reply("Sun, 10:05 pm"), { what: "Answered both questions", when: "Mon, 7:30 am" }, { what: "Accepted Wednesday, 9:00 am", when: "Today, 7:45 am" }],
  },
  {
    id: "l5", name: "Elena Ruiz", kind: "Real estate", about: "Buying a first home", status: "following",
    last: "Reply sent, today", next: "Follow-up 1 in 2 days",
    timeline: [msg("Today, 1:18 am"), reply("Today, 1:18 am")],
  },
  {
    id: "l6", name: "James Okafor", kind: "Real estate", about: "Selling a family home", status: "booked",
    last: "Booked, Tue", next: "Call Fri, 2:00 pm",
    timeline: [msg("Sat, 4:52 pm"), reply("Sat, 4:52 pm"), fu(1, "Mon, 9:00 am"), { what: "Answered both questions", when: "Mon, 6:15 pm" }, { what: "Accepted Friday, 2:00 pm", when: "Tue, 10:02 am" }],
  },
  {
    id: "l7", name: "Hannah Lee", kind: "Clinic", about: "Routine check-up", status: "following",
    last: "Follow-up 1, Wed", next: "Follow-up 2 in 1 day",
    timeline: [msg("Mon, 9:26 pm"), reply("Mon, 9:26 pm"), fu(1, "Wed, 9:00 am")],
  },
  {
    id: "l8", name: "Daniel Park", kind: "Real estate", about: "Buying in Round Rock", status: "needs",
    last: "Replied, 1 hr ago", next: "Asking about one home",
    timeline: [msg("Yesterday, 10:31 pm"), reply("Yesterday, 10:31 pm"), { what: "Replied asking about a specific home", when: "1 hr ago" }],
  },
  {
    id: "l9", name: "Grace Turner", kind: "Home services", about: "Water heater check", status: "following",
    last: "Follow-up 1, today", next: "Follow-up 2 in 3 days",
    timeline: [msg("Sat, 8:14 am"), reply("Sat, 8:14 am"), fu(1, "Today, 9:00 am")],
  },
  {
    id: "l10", name: "Omar Haddad", kind: "Real estate", about: "Buying a townhouse", status: "following",
    last: "Follow-up 2, Mon", next: "Follow-up 3 in 4 days",
    timeline: [msg("Last Wed, 9:44 pm"), reply("Last Wed, 9:44 pm"), fu(1, "Last Fri, 9:00 am"), fu(2, "Mon, 9:00 am")],
  },
  {
    id: "l11", name: "Chloe Martin", kind: "Clinic", about: "Routine check-up", status: "needs",
    last: "Replied, 35 min ago", next: "Wants a new time",
    timeline: [msg("Thu, 6:02 pm"), reply("Thu, 6:02 pm"), { what: "Accepted Monday, 11:00 am", when: "Thu, 6:40 pm" }, { what: "Replied asking to move it", when: "35 min ago" }],
  },
  {
    id: "l12", name: "Ben Foster", kind: "Real estate", about: "Selling in Cedar Park", status: "booked",
    last: "Booked, Mon", next: "Call Thu, 4:30 pm",
    timeline: [msg("Fri, 11:58 pm"), reply("Fri, 11:58 pm"), fu(1, "Sun, 9:00 am"), { what: "Answered both questions", when: "Sun, 1:20 pm" }, { what: "Accepted Thursday, 4:30 pm", when: "Mon, 8:05 am" }],
  },
];
