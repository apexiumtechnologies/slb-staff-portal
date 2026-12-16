// The five sections of the portal and the fields each one collects.
// Field lists follow the client's brief and the documents in the SLB PROJECT folder:
// E-TWP Requirement.docx, TWP Requirement (NCDMB).docx, TWP-Single Entry Form.xlsx,
// LDAP SAP Contractor Registration.pdf and Non-Employee Access Agreement.pdf.

export type Field =
  | { kind: 'text' | 'email' | 'tel' | 'date' | 'number'; name: string; label: string; required?: boolean; hint?: string }
  | { kind: 'textarea'; name: string; label: string; required?: boolean; hint?: string }
  | { kind: 'select'; name: string; label: string; options: string[]; required?: boolean; hint?: string }
  | { kind: 'yesno'; name: string; label: string; required?: boolean; hint?: string }
  | { kind: 'file'; name: string; label: string; required?: boolean; hint?: string; multiple?: boolean }
  | { kind: 'group'; name: string; label: string; count: number; fields: Field[]; hint?: string };

export type Block = { title: string; intro?: string; fields: Field[] };

export type Section = {
  id: 'evisa' | 'twp-sta' | 'twp-consultants' | 'ldap' | 'timesheet';
  title: string;
  summary: string;
  managersOnly?: boolean;
  blocks: Block[];
  agreements?: { file: string; label: string; field: string }[];
};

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
      { kind: 'text', name: 'country', label: 'Country of residence', required: true },
      { kind: 'text', name: 'address', label: 'Address', required: true },
      { kind: 'text', name: 'city', label: 'Town or city', required: true },
      { kind: 'text', name: 'state', label: 'State, province or region (optional)' },
      { kind: 'text', name: 'postal_code', label: 'Postal or ZIP code (optional)' },
      { kind: 'text', name: 'visa_processing_mission', label: 'Nigerian embassy or high commission where the visa will be processed', required: true, hint: 'For example: High Commission of the Federal Republic of Nigeria in Malaysia' },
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
      { kind: 'text', name: 'applicant_company', label: 'Applicant company', required: true, hint: 'For example: Schlumberger' },
      { kind: 'text', name: 'nature_of_business', label: 'Nature of business in the oil and gas industry', required: true, hint: 'For example: Drilling' },
      { kind: 'text', name: 'project', label: 'Project or work you will be deployed on', required: true },
      { kind: 'text', name: 'job_title', label: 'Job title', required: true },
      { kind: 'text', name: 'project_location', label: 'Project location', required: true },
      { kind: 'text', name: 'salary_in_nigeria', label: 'Salary while in Nigeria', required: true },
      { kind: 'textarea', name: 'reason_for_twp', label: 'Reason for inviting you to Nigeria on a temporary work permit', required: true },
      { kind: 'textarea', name: 'job_description', label: 'Job description for the position', required: true },
      { kind: 'textarea', name: 'scope_of_work', label: 'Scope of work to be done', required: true },
      { kind: 'textarea', name: 'specialised_evidence', label: 'Evidence that the skilled services are specialised', required: true },
      { kind: 'date', name: 'project_start', label: 'Project start date', required: true },
      { kind: 'date', name: 'project_end', label: 'Project end date', required: true },
      { kind: 'text', name: 'duration', label: 'Duration', required: true },
      { kind: 'textarea', name: 'skills_for_nigerians', label: 'Skills to be acquired by the Nigerians who will work closely with you', required: true },
    ],
  },
  {
    title: 'Nigerian understudies',
    intro: 'Nigerians who will work closely with you. Add up to two.',
    fields: [
      {
        kind: 'group', name: 'understudies', label: 'Understudy', count: 2,
        fields: [
          { kind: 'text', name: 'name', label: 'Full name' },
          { kind: 'text', name: 'job_title', label: 'Current job title' },
          { kind: 'textarea', name: 'skills', label: 'Expected skills to be acquired' },
          { kind: 'email', name: 'email', label: 'Email address' },
          { kind: 'tel', name: 'phone', label: 'Phone number' },
        ],
      },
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

export const SECTIONS: Section[] = [
  {
    id: 'evisa',
    title: 'E-Visa',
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
  { id: 'twp-sta', title: 'TWP for STA', summary: 'Temporary work permit: personal, travel and assignment details, understudies and documents.', blocks: twpBlocks() },
  { id: 'twp-consultants', title: 'TWP for Consultants', summary: 'Temporary work permit for consultants: same details and documents as TWP for STA.', blocks: twpBlocks() },
  {
    id: 'ldap',
    title: 'LDAP',
    summary: 'LDAP SAP contractor registration, documents and signed agreements.',
    agreements: [
      { file: 'non-employee-access-agreement.pdf', label: 'Non-Employee Access Agreement', field: 'signed_access_agreement' },
      { file: 'naw-ip-confidentiality-agreement.pdf', label: 'NAW Contractor Intellectual Property and Confidential Information Agreement', field: 'signed_ip_agreement' },
    ],
    blocks: [
      {
        title: 'Personal details (LDAP SAP contractor registration)',
        fields: [
          { kind: 'text', name: 'forenames', label: 'Forenames', required: true },
          { kind: 'text', name: 'surname', label: 'Surname', required: true },
          { kind: 'text', name: 'job_code', label: 'Job code' },
          { kind: 'text', name: 'job_title', label: 'Job title', required: true },
          { kind: 'text', name: 'nationality', label: 'Nationality', required: true },
          { kind: 'date', name: 'date_of_birth', label: 'Date of birth', required: true },
          { kind: 'select', name: 'gender', label: 'Gender', options: ['Male', 'Female'], required: true },
          { kind: 'text', name: 'place_of_birth', label: 'Place of birth (city and country)', required: true },
          { kind: 'select', name: 'family_status', label: 'Family status', options: ['Single', 'Married', 'Divorced', 'Widowed'], required: true },
          { kind: 'date', name: 'date_of_marriage', label: 'Date of marriage (if married)' },
          { kind: 'textarea', name: 'current_address', label: 'Current address', required: true },
          { kind: 'text', name: 'postcode', label: 'Postcode' },
          { kind: 'text', name: 'driving_licence', label: 'Driving licence number' },
          { kind: 'tel', name: 'telephone', label: 'Telephone number', required: true },
          { kind: 'email', name: 'email', label: 'Email address', required: true },
        ],
      },
      {
        title: 'Dependants', intro: 'Leave blank if none.',
        fields: [{
          kind: 'group', name: 'dependants', label: 'Dependant', count: 3,
          fields: [
            { kind: 'text', name: 'full_name', label: 'Full name' },
            { kind: 'date', name: 'date_of_birth', label: 'Date of birth' },
            { kind: 'text', name: 'place_of_birth', label: 'Place of birth' },
            { kind: 'text', name: 'relationship', label: 'Relationship' },
          ],
        }],
      },
      {
        title: 'Next of kin or emergency contact',
        fields: [
          { kind: 'text', name: 'nok_name', label: 'Name', required: true },
          { kind: 'text', name: 'nok_relationship', label: 'Relationship', required: true },
          { kind: 'textarea', name: 'nok_address', label: 'Address', required: true },
          { kind: 'tel', name: 'nok_day_phone', label: 'Day telephone', required: true },
          { kind: 'tel', name: 'nok_evening_phone', label: 'Evening telephone' },
        ],
      },
      {
        title: 'Contract and assignment details', intro: 'Your supervisor may help you complete this part.',
        fields: [
          { kind: 'select', name: 'contractor_type', label: 'Contractor type', required: true, options: [
            'Retained for advising (for example lawyers, marketing, media advisers)',
            'Joint venture (SLB holds less than 50% ownership)',
            'Engaged in generating activities (for example field drivers, operators, wellsite staff)',
            'Office access requestor (for example cleaner, canteen staff)',
            'Engaged in support activities requiring intranet',
          ] },
          { kind: 'select', name: 'contract_relationship', label: 'Contract', required: true, options: ['Direct contractual relationship with third party', 'Direct contractual relationship with SLB'] },
          { kind: 'select', name: 'contract_term', label: 'Contract term', required: true, options: ['Long term (more than 3 months)', 'Short term (less than 3 months)'] },
          { kind: 'date', name: 'start_date', label: 'Starting date', required: true },
          { kind: 'date', name: 'end_date', label: 'Ending date', required: true },
          { kind: 'text', name: 'assignment_location', label: 'Assignment (city and country)', required: true },
          { kind: 'text', name: 'segment', label: 'Segment' },
          { kind: 'text', name: 'sub_segment', label: 'Sub-segment' },
          { kind: 'text', name: 'manager_name', label: 'Manager name', required: true },
          { kind: 'text', name: 'personnel_manager', label: 'Personnel manager' },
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
    ],
  },
  {
    id: 'timesheet',
    title: 'Timesheets',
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
  for (const a of section.agreements ?? []) fs.push({ kind: 'file', name: a.field, label: `Signed ${a.label}`, required: true });
  return fs;
}

/** The person's display name for a submission. */
export function nameFrom(section: Section, data: Record<string, unknown>): string {
  const s = (k: string) => (typeof data[k] === 'string' ? (data[k] as string).trim() : '');
  if (section.id === 'evisa') return s('full_name');
  if (section.id === 'ldap') return [s('forenames'), s('surname')].filter(Boolean).join(' ');
  return [s('first_name'), s('middle_name'), s('surname')].filter(Boolean).join(' ');
}
