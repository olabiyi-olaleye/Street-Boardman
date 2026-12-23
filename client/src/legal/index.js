import terms from './terms';
import privacy from './privacy';
import responsibleGambling from './responsibleGambling';
import cookies from './cookies';
import boardmanAgreement from './boardmanAgreement';

// The legal documents (FEAT-101). Each file holds one document:
//   status: 'pending'  no approved text yet; the page says it is being prepared
//           'draft'    shown with a "draft pending legal review" label
//           'approved' the real, lawyer-approved text
//   updated: 'YYYY-MM-DD' of the current text (null while pending)
//   sections: [{ heading, paragraphs: [string] }]
// Replace a file's content when a lawyer approves its text. Sign-up links
// to a document only once it is approved (see isApproved).
export const LEGAL_DOCS = {
  terms,
  privacy,
  'responsible-gambling': responsibleGambling,
  cookies,
  // Boardmen only (FEAT-105).
  'boardman-agreement': boardmanAgreement,
};

export const LEGAL_SLUGS = Object.keys(LEGAL_DOCS);

export function isApproved(slug) {
  return LEGAL_DOCS[slug]?.status === 'approved';
}
