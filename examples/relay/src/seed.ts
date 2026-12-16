export type Msg = { from: "customer" | "agent"; name: string; at: string; body: string };
export type Conv = {
  id: string; customer: string; company: string; email: string; subject: string; preview: string; channel: "Email" | "Chat";
  priority: "Urgent" | "High" | "Normal"; waiting: string; tag: string; messages: Msg[]; article?: { title: string; url: string };
  draft: string;
};

export const TEAM = [
  { name: "Maya Chen", role: "Support lead", color: "#7C5CFF" },
  { name: "Leo Park", role: "Support", color: "#14B8A6" },
  { name: "Ana Ruiz", role: "Support", color: "#F59E0B" },
];

export const CONVS: Conv[] = [
  {
    id: "4821", customer: "Priya Nair", company: "Northwind Foods", email: "priya@northwind.co", channel: "Email", priority: "Urgent", waiting: "12m", tag: "Billing",
    subject: "Charged twice for the March invoice", preview: "Hi team, our card was charged twice for invoice #INV-2291 this morning…",
    messages: [
      { from: "customer", name: "Priya Nair", at: "9:41 AM", body: "Hi team, our card was charged twice for invoice #INV-2291 this morning. Can you refund the duplicate? We're on the Growth plan." },
    ],
    article: { title: "Refunding a duplicate charge", url: "help.relay.so/refunds" },
    draft: "Hi Priya, sorry about that! I can see two charges of $249 for INV-2291 on March 3. I've refunded the duplicate just now, and it will be back on your card in 3–5 business days. Nothing else changes on your Growth plan. — Maya",
  },
  {
    id: "4819", customer: "Tom Becker", company: "Lumen Labs", email: "tom@lumenlabs.io", channel: "Chat", priority: "High", waiting: "24m", tag: "Integrations",
    subject: "Slack alerts stopped after workspace rename", preview: "We renamed our Slack workspace yesterday and now no alerts come through…",
    messages: [{ from: "customer", name: "Tom Becker", at: "9:29 AM", body: "We renamed our Slack workspace yesterday and now no alerts come through. Do we need to reconnect?" }],
    article: { title: "Reconnecting Slack after a rename", url: "help.relay.so/slack" },
    draft: "Hi Tom — yes, a rename breaks the old token. Go to Settings → Integrations → Slack and click Reconnect; your channels and rules stay as they are. — Maya",
  },
  {
    id: "4817", customer: "Sofia Rossi", company: "Atelier Verde", email: "sofia@atelierverde.it", channel: "Email", priority: "Normal", waiting: "41m", tag: "Account",
    subject: "Add two seats for our new hires", preview: "Could you add two more seats? Giulia and Marco start on Monday.",
    messages: [{ from: "customer", name: "Sofia Rossi", at: "9:12 AM", body: "Could you add two more seats? Giulia and Marco start on Monday." }],
    draft: "Hi Sofia, done — two seats are added and invites are on their way to Giulia and Marco. — Maya",
  },
  {
    id: "4812", customer: "James Okafor", company: "Brightline", email: "james@brightline.com", channel: "Chat", priority: "Normal", waiting: "1h", tag: "Feature request",
    subject: "Export conversations to CSV?", preview: "Is there a way to export last quarter's conversations for our audit?",
    messages: [{ from: "customer", name: "James Okafor", at: "8:50 AM", body: "Is there a way to export last quarter's conversations for our audit?" }],
    draft: "Hi James, yes: Analytics → Export lets you pick a date range and download a CSV. — Maya",
  },
  {
    id: "4808", customer: "Hana Sato", company: "Kumo Studio", email: "hana@kumo.studio", channel: "Email", priority: "High", waiting: "1h", tag: "Bug",
    subject: "Attachments over 10 MB fail to upload", preview: "Customers keep telling us their PDF attachments bounce…",
    messages: [{ from: "customer", name: "Hana Sato", at: "8:44 AM", body: "Customers keep telling us their PDF attachments bounce when they're over 10 MB." }],
    draft: "Hi Hana, thanks for flagging. The limit is 25 MB, so this is a bug — we've opened a fix and I'll update you today. — Maya",
  },
  {
    id: "4801", customer: "Daniel Weiss", company: "Feldmann GmbH", email: "d.weiss@feldmann.de", channel: "Email", priority: "Normal", waiting: "2h", tag: "Billing",
    subject: "VAT number on invoices", preview: "Please add our VAT number DE 81 437 2290 to future invoices.",
    messages: [{ from: "customer", name: "Daniel Weiss", at: "7:58 AM", body: "Please add our VAT number DE 81 437 2290 to future invoices." }],
    draft: "Hi Daniel, added — every invoice from now on will show DE 81 437 2290. — Maya",
  },
];

export const STATS = {
  firstResponse: "4m 12s", csat: "96%", resolvedToday: 128, aiDrafts: "71%",
  week: [62, 74, 81, 69, 92, 104, 128],
  days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};
