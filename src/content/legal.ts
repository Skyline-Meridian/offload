/**
 * The legal pages. Terms, privacy and refund text is copied as it is from the WordPress pages and belongs to Offload.
 * `**text**` is bold. The cookie policy is new: WordPress had none.
 */

export type LegalBlock =
  | { type: 'heading'; text: string }
  | { type: 'text'; text: string }
  | { type: 'bullets'; items: readonly string[] }
  | { type: 'numbers'; items: readonly string[] }

export type LegalDocument = {
  title: string
  description: string
  effective: string
  blocks: readonly LegalBlock[]
}

export const terms: LegalDocument = {
  title: 'Terms & Conditions',
  description: 'The terms that govern your use of Offload.',
  effective: '17th of December 2024',
  blocks: [
    { type: 'heading', text: 'Introduction' },
    {
      type: 'text',
      text: 'These Terms and Conditions govern your use of Offload. By accessing or using the platform, you agree to comply with these terms.',
    },
    { type: 'heading', text: 'Player Interactions' },
    { type: 'text', text: 'If you are working under the **RFU (Rugby Football Union)**:' },
    {
      type: 'bullets',
      items: [
        "You **must not** contact a player on Offload unless their profile displays an **'Contract ending soon'** banner.",
        'Players working under the RFU with a contract exceeding **12 months** may not initiate conversations with other clubs.',
      ],
    },
    {
      type: 'text',
      text: 'Offload reserves the right to monitor and restrict communication in breach of these terms.',
    },
    { type: 'heading', text: 'User Conduct' },
    { type: 'text', text: 'By using Offload, you agree to:' },
    {
      type: 'bullets',
      items: [
        'Provide accurate and truthful information in your profile.',
        'Provide truthful information about your health, well being and injury status.',
        'Refrain from inappropriate, unauthorized, or unethical use of the platform.',
      ],
    },
    { type: 'text', text: 'Offload reserves the right to suspend or terminate accounts that violate these terms.' },
    { type: 'heading', text: 'Liability Disclaimer' },
    { type: 'text', text: 'Offload provides a platform for connection and opportunity but is not responsible for:' },
    {
      type: 'bullets',
      items: [
        'Outcomes of interactions between players, clubs, or unions.',
        'Contracts, negotiations, or decisions made outside of the platform.',
        'Personal information shared willingly by users.',
      ],
    },
    { type: 'text', text: 'For any questions, please contact us at ella.amory@offloadagency.com' },
    { type: 'text', text: '**Thank you for choosing Offload!**' },
  ],
}

export const privacy: LegalDocument = {
  title: 'Privacy Policy',
  description: 'How Offload collects, uses and protects your data.',
  effective: '17th of December 2024',
  blocks: [
    { type: 'heading', text: 'Introduction' },
    {
      type: 'text',
      text: 'Welcome to Offload! We are committed to protecting your privacy and ensuring your personal data is handled responsibly. This Privacy Policy explains how we collect, use, and safeguard your data when you use our platform.',
    },
    { type: 'heading', text: 'What Data We Collect' },
    { type: 'text', text: 'When you sign up to Offload, we may collect the following information:' },
    {
      type: 'bullets',
      items: [
        '**Personal Information:** Name, email address, rugby-related profile details (e.g., skills, experience, achievements), and general contact details.',
        '**Usage Data:** Information about how you use our platform, including device and browser information.',
      ],
    },
    { type: 'text', text: 'We do **not** collect or process bank details or financial information.' },
    { type: 'heading', text: 'How We Use Your Data' },
    { type: 'text', text: 'We use your information to:' },
    {
      type: 'numbers',
      items: [
        'Provide and improve our services.',
        'Facilitate connections between players, clubs, unions, and institutions.',
        'Send platform updates, important notices, and relevant communications.',
      ],
    },
    { type: 'heading', text: 'Sharing Personal Information' },
    {
      type: 'bullets',
      items: [
        'We do **not** share your personal data with third parties without your consent.',
        'You are responsible for being mindful about sharing personal or sensitive information on the platform. If you choose to share details such as your contact information, that is at your own risk.',
      ],
    },
    {
      type: 'text',
      text: '**Important:** Do not share any **banking details** or send money to individuals on the platform. Offload does not require financial transactions between users.',
    },
    { type: 'heading', text: 'Your Responsibilities' },
    { type: 'text', text: 'By using Offload, you agree to:' },
    {
      type: 'bullets',
      items: [
        'Protect your personal information and be cautious about sharing sensitive details.',
        'Understand that Offload is not responsible for interactions or outcomes that arise from sharing personal data.',
      ],
    },
    { type: 'heading', text: 'Data Protection and Security' },
    {
      type: 'text',
      text: 'We implement technical and organizational measures to protect your data. However, no platform is 100% secure, so we encourage users to take appropriate precautions.',
    },
    {
      type: 'text',
      text: 'If you have questions about this Privacy Policy or your data, please contact us at ella.amory@offloadagency.com',
    },
  ],
}

export const refund: LegalDocument = {
  title: 'Refund Policy',
  description: 'How refunds and cancellations of Offload memberships work.',
  effective: '14th of January 2025',
  blocks: [
    { type: 'text', text: 'Thank you for using Offload. Please read our Refund Policy carefully.' },
    { type: 'heading', text: 'Membership Payments' },
    {
      type: 'bullets',
      items: [
        'Offload offers memberships to clubs, unions, universities, and colleges.',
        'Once a payment is made, it is **refundable,** as long as you can reach an agreement with a member of staff based on:',
      ],
    },
    {
      type: 'bullets',
      items: [
        'If you no longer wish to use the platform.',
        'If the platform is no longer useful to your institution.',
        'If you can no longer afford the service.',
        'If you have found a better platform providing similar services.',
      ],
    },
    { type: 'heading', text: 'Cancellation of Membership' },
    {
      type: 'bullets',
      items: [
        'Users may cancel their membership at any time.',
        'Upon cancellation, Offload will stop any **future payments** associated with the membership.',
        'Any payment already made prior to cancellation will be refunded under agreement.',
      ],
    },
    {
      type: 'text',
      text: 'For questions regarding membership cancellations, please contact ella.amory@offloadagency.com',
    },
  ],
}

export const cookies: LegalDocument = {
  title: 'Cookie Policy',
  description: 'The cookies and outside services Offload uses, and how to change your choice.',
  effective: '21st of November 2026',
  blocks: [
    { type: 'heading', text: 'What this page covers' },
    {
      type: 'text',
      text: 'Offload uses a small number of cookies and outside services. This page lists each one by category. On your first visit a banner lets you accept all, reject the non-essential ones, or choose. You can open it again at any time with “Cookie settings” in the footer.',
    },
    { type: 'heading', text: 'Essential' },
    { type: 'text', text: 'These are always on, because the site cannot work without them.' },
    {
      type: 'bullets',
      items: [
        '**Session cookie:** keeps you signed in. It is removed when you sign out or when it expires.',
        '**Security cookies:** protect forms and sign-in from misuse.',
        '**Cookie choice:** a first-party cookie that remembers your choices for 12 months.',
        '**Google reCAPTCHA v3:** checks that a person, not a bot, is using the sign-up, sign-in, password reset and contact forms. It loads only on those forms. See [Google’s privacy policy](https://policies.google.com/privacy).',
        '**Google address search:** helps managers find an address on the dashboard forms that have an address field. It loads only there, for signed-in managers.',
      ],
    },
    { type: 'heading', text: 'Maps' },
    {
      type: 'text',
      text: 'Organisation and offer pages can show an embedded Google Map. It is off until you accept the “maps” category. Until then the page shows the address as text and a “Show map” button.',
    },
    { type: 'heading', text: 'Analytics' },
    {
      type: 'text',
      text: 'Offload does not use analytics cookies in this release. The category is ready for later and is off unless you accept it.',
    },
    { type: 'heading', text: 'Payments' },
    {
      type: 'text',
      text: 'When a manager subscribes, the payment page is run by Stripe. Stripe may set its own cookies there. See [Stripe’s privacy policy](https://stripe.com/privacy).',
    },
    { type: 'heading', text: 'Questions' },
    { type: 'text', text: 'If you have questions about cookies, please contact us at ella.amory@offloadagency.com' },
  ],
}
