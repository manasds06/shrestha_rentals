type Reminder = {
  tenantName: string;
  landlordName: string;
  home: string;
  dueDate: string;
  owing: string;
  received?: string;
};

export function rentReminder({ tenantName, landlordName, home, dueDate, owing, received }: Reminder) {
  return {
    subject: `Rent reminder: ${owing} was due ${dueDate}`,
    text: [
      `Hi ${tenantName},`,
      `This is a reminder that ${owing} in rent for ${home} was due on ${dueDate} and has not been recorded as received.`,
      received && `${received} of this payment has already been received.`,
      `Please send it by Interac e-Transfer, then click "Mark paid" on the Rent page of your tenant account.`,
      `If you have already paid, or something looks wrong, just reply to this email.`,
      `Thank you,\n${landlordName}`,
    ].filter(Boolean).join("\n\n"),
  };
}
