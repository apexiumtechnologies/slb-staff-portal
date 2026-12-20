// The five sections of the portal and the fields each one collects.
// Field lists follow the client's brief and the documents in the SLB PROJECT folder:
// E-TWP Requirement.docx, TWP Requirement (NCDMB).docx, TWP-Single Entry Form.xlsx,
// LDAP SAP Contractor Registration.pdf and Non-Employee Access Agreement.pdf.

export type Field =
  | { kind: 'text' | 'email' | 'tel' | 'date' | 'number'; name: string; label: string; required?: boolean; hint?: string }
  | { kind: 'textarea'; name: string; label: string; required?: boolean; hint?: string }
  | { kind: 'select'; name: string; label: string; options: string[]; required?: boolean; hint?: string }
  | { kind: 'yesno'; name: string; label: string; required?: boolean; hint?: string }
  | { kind: 'file'; name: string; label: string; required?: boolean; hint?: string; multiple?: boolean; excel?: boolean }
  | { kind: 'group'; name: string; label: string; count: number; fields: Field[]; hint?: string };

/** showFor: the block only applies to people in these categories (see Section.categoryField). */
export type Block = { title: string; intro?: string; fields: Field[]; showFor?: string[] };

export type Section = {
  id: 'evisa' | 'twp-sta' | 'twp-consultants' | 'ldap' | 'timesheet';
  title: string;
  summary: string;
  managersOnly?: boolean;
  blocks: Block[];
  /** Documents to download, complete and upload back (agreements, the TWP single entry form). */
  agreements?: Download[];
  downloadsTitle?: string;
  downloadsIntro?: string;
  /** A select field whose answer decides which blocks and downloads apply. */
  categoryField?: string;
};

export type Download = { file: string; label: string; field: string; uploadLabel: string; excel?: boolean; showFor?: string[] };

/** Whether a block or download applies, given the person's category. */
export const applies = (x: { showFor?: string[] }, category: string) => !x.showFor || x.showFor.includes(category);

const INTL_CONSULTANT = 'International consultant';
const INTL_EMPLOYEE = 'International employee';
const LOCAL_CONSULTANT = 'Local consultant';
const LOCAL_EMPLOYEE = 'Local employee';
const INTERNATIONAL = [INTL_CONSULTANT, INTL_EMPLOYEE];

const yes = (name: string, label: string): Field => ({ kind: 'yesno', name, label, required: true });

const twpBlocks = (): Block[] => [
  {
    title: 'Personal details',
    intro: 'As on your international passport.',
    fields: [
      { kind: 'select', name: 'title', label: 'Title', options: ['Mr', 'Mrs', 'Ms', 'Miss', 'Dr', 'Engr', 'Other'], required: true },
      { kind: 'text', name: 'surname', label: 'Surname', required: true },
      { kind: 'text', name: 'first_name', label: 'First name', required: true },
      { kind: 'text', name: 'middle_name', label: 'Middle name' },
      { kind: 'date', name: 'date_of_birth', label: 'Date of birth', required: true },
      { kind: 'text', name: 'place_of_birth', label: 'Place of birth', required: true },
      { kind: 'text', name: 'country_of_birth', label: 'Country of birth', required: true },
      { kind: 'text', name: 'nationality', label: 'Nationality', required: true },
      { kind: 'text', name: 'other_nationality', label: 'Other nationality (optional)' },
      { kind: 'text', name: 'previous_nationality', label: 'Previous nationality (optional)' },
      { kind: 'select', name: 'gender', label: 'Gender', options: ['Male', 'Female'], required: true },
      { kind: 'select', name: 'marital_status', label: 'Marital status', options: ['Single', 'Married', 'Divorced', 'Widowed'], required: true },
      { kind: 'text', name: 'occupation', label: 'Occupation', required: true },
      { kind: 'text', name: 'qualification', label: 'Highest qualification', required: true },
    ],
  },
  {
    title: 'Contact and home address',
    fields: [
      { kind: 'email', name: 'email', label: 'Email address', required: true },
      { kind: 'tel', name: 'phone', label: 'Phone number (with country code)', required: true },
      { kind: 'tel', name: 'whatsapp', label: 'WhatsApp number (with country code)', hint: 'Leave blank if it is the same as your phone number' },
      { kind: 'text', name: 'country', label: 'Country of residence', required: true },
      { kind: 'text', name: 'address', label: 'Address', required: true },
      { kind: 'text', name: 'city', label: 'Town or city', required: true },
      { kind: 'text', name: 'state', label: 'State, province or region (optional)' },
      { kind: 'text', name: 'postal_code', label: 'Postal or ZIP code (optional)' },
    ],
  },
  {
    title: 'Travel details (E-TWP)',
    fields: [
      { kind: 'date', name: 'arrival_date', label: 'Intended date of arrival', required: true },
      { kind: 'date', name: 'return_date', label: 'Intended date of return', required: true },
      { kind: 'text', name: 'stay_duration', label: 'Duration of intended stay', required: true, hint: 'A TWP stay is not more than 90 days' },
      yes('visa_last_3_years', 'Have you applied for a Nigerian visa in the last 3 years?'),
      { kind: 'text', name: 'previous_visa_number', label: 'If yes: visa number' },
      { kind: 'text', name: 'previous_permit_class', label: 'If yes: permit class' },
      yes('visited_nigeria', 'Have you ever visited Nigeria?'),
      yes('fingerprints_collected', 'Have your fingerprints been collected previously?'),
      yes('military_service', 'Have you ever served in the military?'),
    ],
  },
  {
    title: 'Assignment details (TWP requirements, NCDMB)',
    intro: 'Your supervisor may help you complete this part.',
    fields: [
      { kind: 'text', name: 'applicant_company', label: 'Applicant company', required: true },
      { kind: 'text', name: 'visa_processing_mission', label: 'Nigerian embassy or high commission where the visa will be processed', required: true },
      { kind: 'text', name: 'project', label: 'Project or work you will be deployed on', required: true },
      { kind: 'text', name: 'job_title', label: 'Job title', required: true },
      { kind: 'text', name: 'project_location', label: 'Location (country, state and city)', required: true },
      { kind: 'text', name: 'salary_in_nigeria', label: 'Salary while in Nigeria', required: true },
      { kind: 'textarea', name: 'reason_for_twp', label: 'Reason for inviting you to Nigeria on a temporary work permit', required: true },
      { kind: 'textarea', name: 'job_description', label: 'Job description for the position', required: true },
      { kind: 'textarea', name: 'scope_of_work', label: 'Scope of work to be done', required: true },
      { kind: 'textarea', name: 'specialised_evidence', label: 'Evidence that the skilled services are specialised' },
      { kind: 'date', name: 'project_start', label: 'Project start date', required: true },
      { kind: 'date', name: 'project_end', label: 'Project end date', required: true },
      { kind: 'text', name: 'duration', label: 'Duration', required: true },
      { kind: 'textarea', name: 'skills_for_nigerians', label: 'Skills to be acquired by the Nigerians who will work closely with you' },
    ],
  },
  {
    title: 'Documents',
    intro: 'PDF, JPG or PNG, up to 10 MB each.',
    fields: [
      { kind: 'file', name: 'passport_data_page', label: 'International passport data page', required: true },
      { kind: 'file', name: 'passport_photo', label: 'Passport photograph', required: true },
      { kind: 'file', name: 'cv', label: 'CV or resume', required: true },
      { kind: 'file', name: 'medical_certificate', label: 'Medical certificate', required: true },
      { kind: 'file', name: 'academic_certificates', label: 'Academic qualification or skills certificates', required: true, multiple: true },
      { kind: 'file', name: 'english_diploma', label: 'Diploma or degree certificate in English', required: true },
      { kind: 'file', name: 'flight_itinerary', label: 'Flight itinerary (a dummy ticket is fine; entry and departure not more than 90 days apart)', required: true },
    ],
  },
];


const singleEntryForm = {
  agreements: [{ file: 'twp-single-entry-form.xlsx', label: 'TWP Single Entry Form', field: 'single_entry_form', uploadLabel: 'Completed TWP Single Entry Form', excel: true }],
  downloadsTitle: 'TWP Single Entry Form',
  downloadsIntro: 'Download the form, fill in every field on both sheets (the single entry form and the details of the Nigerian understudies), save it, then upload the completed Excel file here. All fields in the form are required.',
};

export const SECTIONS: Section[] = [
  {
    id: 'evisa',
    title: 'E-VISA',
    summary: 'Name, international passport and photograph.',
    blocks: [
      { title: 'Your details', fields: [{ kind: 'text', name: 'full_name', label: 'Full name (as on passport)', required: true }] },
      {
        title: 'Documents', intro: 'PDF, JPG or PNG, up to 10 MB each.',
        fields: [
          { kind: 'file', name: 'passport_data_page', label: 'International passport data page', required: true },
          { kind: 'file', name: 'passport_photo', label: 'Passport photograph', required: true },
        ],
      },
    ],
  },
  { id: 'twp-sta', title: 'TWP FOR STA', summary: 'Temporary work permit: personal, travel and assignment details, documents and the single entry form.', blocks: twpBlocks(), ...singleEntryForm },
  { id: 'twp-consultants', title: 'TWP FOR CONSULTANTS', summary: 'Temporary work permit for consultants: same details and documents as TWP FOR STA.', blocks: twpBlocks(), ...singleEntryForm },
  {
    id: 'ldap',
    title: 'LDAP',
    summary: 'For consultants and employees: your documents, the LDAP forms, and TWP details, contract or SOW where they apply.',
    categoryField: 'category',
    agreements: [
      { file: 'ldap-sap-contractor-registration.pdf', label: 'LDAP SAP Contractor Registration', field: 'ldap_registration', uploadLabel: 'Completed LDAP SAP Contractor Registration' },
      { file: 'non-employee-access-agreement.pdf', label: 'Non-Employee Access Agreement', field: 'signed_access_agreement', uploadLabel: 'Signed Non-Employee Access Agreement' },
      { file: 'naw-ip-confidentiality-agreement.pdf', label: 'NAW Contractor Intellectual Property and Confidential Information Agreement', field: 'signed_ip_agreement', uploadLabel: 'Signed NAW Contractor Intellectual Property and Confidential Information Agreement' },
      { file: 'twp-single-entry-form.xlsx', label: 'TWP Single Entry Form (for international consultants and employees)', field: 'single_entry_form', uploadLabel: 'Completed TWP Single Entry Form (Excel, both sheets filled)', excel: true, showFor: INTERNATIONAL },
    ],
    downloadsTitle: 'Forms to download',
    downloadsIntro: 'Download each form, fill it in and sign it, then upload the completed copy. A clear scan or photo is fine.',
    blocks: [
      {
        title: 'Your details',
        fields: [
          { kind: 'text', name: 'full_name', label: 'Full name', required: true },
          { kind: 'select', name: 'category', label: 'I am a', options: [INTL_CONSULTANT, INTL_EMPLOYEE, LOCAL_CONSULTANT, LOCAL_EMPLOYEE], required: true, hint: 'The form shows the parts that apply to you.' },
        ],
      },
      {
        title: 'Documents', intro: 'PDF, JPG or PNG, up to 10 MB each.',
        fields: [
          { kind: 'file', name: 'medical_certificate', label: 'Medical certificate', required: true },
          { kind: 'file', name: 'degree_certificate', label: 'Degree certificate', required: true },
          { kind: 'file', name: 'birth_certificate', label: 'Birth certificate', required: true },
          { kind: 'file', name: 'offer_letter', label: 'Offer letter', required: true },
          { kind: 'file', name: 'cv', label: 'Current CV', required: true },
        ],
      },
      ...twpBlocks().map((b): Block => ({
        ...b,
        title: `TWP: ${b.title.replace(/ \(E-TWP\)| \(TWP requirements, NCDMB\)/, '')}`,
        intro: ['For international consultants and employees.', b.intro].filter(Boolean).join(' '),
        // CV and medical certificate are already in Documents above.
        fields: b.fields.filter((f) => f.name !== 'cv' && f.name !== 'medical_certificate'),
        showFor: INTERNATIONAL,
      })),
      {
        title: 'Contract (for local consultants)',
        intro: 'Upload the contract the company gave you.',
        showFor: [LOCAL_CONSULTANT],
        fields: [{ kind: 'file', name: 'contract', label: 'Contract', required: true }],
      },
      {
        title: 'SOW (Statement of Work, only for international consultants)',
        intro: 'Upload your Statement of Work.',
        showFor: [INTL_CONSULTANT],
        fields: [{ kind: 'file', name: 'sow', label: 'Statement of Work (SOW)', required: true }],
      },
    ],
  },
  {
    id: 'timesheet',
    title: 'TIMESHEET',
    summary: 'Monthly timesheets and manpower invoices. Managers only.',
    managersOnly: true,
    blocks: [],
  },
];

export const WORKER_SECTIONS = SECTIONS.filter((s) => !s.managersOnly);
export const getSection = (id: string) => SECTIONS.find((s) => s.id === id);

/** Every field of a section, flattened, for validation and display. */
export function allFields(section: Section): Field[] {
  const fs = section.blocks.flatMap((b) => b.fields);
  for (const a of section.agreements ?? []) fs.push({ kind: 'file', name: a.field, label: a.uploadLabel, required: true });
  return fs;
}

/** The person's display name for a submission. */
export function nameFrom(section: Section, data: Record<string, unknown>): string {
  const s = (k: string) => (typeof data[k] === 'string' ? (data[k] as string).trim() : '');
  if (section.id === 'evisa' || section.id === 'ldap') return s('full_name') || [s('forenames'), s('surname')].filter(Boolean).join(' ');
  return [s('first_name'), s('middle_name'), s('surname')].filter(Boolean).join(' ');
}
