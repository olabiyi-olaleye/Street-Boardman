// Pilot privacy notice (FEAT-104). A plain description of what the code
// does today, written for testers; NOT lawyer-approved. Every statement
// here must stay true of the code: if you change what is collected, kept
// or shared, change this too. Replace with the approved notice (and set
// status: 'approved') before real money.
export default {
  title: 'Privacy notice',
  status: 'draft',
  draftLabel: 'Pilot notice — draft pending legal review',
  updated: '2026-12-23',
  sections: [
    {
      heading: 'About this pilot',
      paragraphs: [
        'StreetBoardman is being tested with a small group. No real money is used: balances, stakes and payouts are demo naira.',
        'This notice explains what the app records about you during the pilot, why, and how long it is kept. The company details of who runs StreetBoardman will be added here once registered.',
      ],
    },
    {
      heading: 'What we record',
      paragraphs: [
        'Your account: full name, phone number, your role (Better or Boardman), and your PIN. The PIN is stored only in a scrambled form that cannot be turned back into the PIN.',
        'Boardmen also give a business location, and may upload an ID document photo for approval.',
        'Your activity: bets, competitions, deposits, withdrawals (including the bank account you ask to be paid to), balance changes, notifications and any feedback you send.',
        'Photos uploaded as evidence of a competition result.',
        'That you confirmed you are 18 or older, and when.',
        'If you verify your ID: the type (BVN or NIN), the result, and your date of birth. We do not store the number itself, only a keyed code made from it, used to stop one ID being used for several accounts. During the pilot the check is a test version: your number is not sent to any outside company.',
        'A device check made from your internet address and browser type when you sign up, used to spot one person opening many accounts.',
        'Server logs: for each request, your internet address, browser type and the page or action requested. PINs, ID numbers and login cookies are removed from logs.',
      ],
    },
    {
      heading: 'Why we use it',
      paragraphs: [
        'To run your account and competitions, work out payouts, and keep an exact record of every balance change.',
        'To keep the platform for adults only, stop fraud and duplicate accounts, and apply betting and deposit limits.',
        'To answer your questions and fix problems you report.',
        'We do not sell your data or use it for advertising.',
      ],
    },
    {
      heading: 'Who can see it',
      paragraphs: [
        'StreetBoardman staff, to run the pilot, answer questions and stop misuse. Staff see only the account fields their role needs, and sensitive staff actions are recorded.',
        'Other users do not see your phone number. A ticket you share shows the bet and how it ended, not who placed it. Evidence photos can be seen only by staff, the person who uploaded them, and people with a bet in that competition.',
        'Our hosting providers store the app and its data on servers in Frankfurt, Germany.',
        'Once text messages are switched on, your phone number and one-time codes go to our SMS provider so the text can be delivered. During the pilot, no texts are sent.',
      ],
    },
    {
      heading: 'How long we keep it',
      paragraphs: [
        'One-time codes: deleted 7 days after they expire.',
        'Notifications: deleted after 180 days.',
        'Feedback messages: deleted after 12 months.',
        'The sign-up device check: cleared 90 days after you sign up.',
        'Server logs: kept by our hosting provider for a limited period, then deleted.',
        'Your account and activity: while your account is open. Money records are kept after you delete your account (see below); how long they will be kept is still being decided with legal advice.',
      ],
    },
    {
      heading: 'Your choices',
      paragraphs: [
        'Download your data: on your Profile, open "Your data: download or delete" for a copy of what we hold about you.',
        'Delete your account: from the same screen, once your balance is zero and nothing is still being processed. Your name and phone number are replaced, your PIN, device check, ID code and date of birth are removed, and your notifications and feedback are deleted. Your bets, deposits, withdrawals and the related records are kept, linked to "Deleted user", because every movement of money must stay accounted for.',
        'Correct your details or ask a question: use the Feedback button after you log in.',
        'You can also complain to the Nigeria Data Protection Commission.',
      ],
    },
    {
      heading: 'Cookies',
      paragraphs: [
        'The app uses two cookies, only to keep you logged in. There are no advertising or tracking cookies.',
      ],
    },
  ],
};
