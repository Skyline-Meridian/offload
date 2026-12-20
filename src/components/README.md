# Component catalogue

Look here before writing a component. Add or change a line in the same commit as the component.
The development page `/dev/components` shows the primitives (it returns 404 in production).

## ui/ (primitives, no business knowledge)

| Component | For | Main props |
|---|---|---|
| `Button`, `LinkButton`, `buttonClasses` | Actions and links that look like buttons | `variant` primary, secondary, ghost (orange outline), outline (dark outline), danger; `size` md, sm |
| `FacebookIcon`, `YoutubeIcon`, `LinkedinIcon`, `InstagramIcon` | Brand marks for social links (the icon set has none) | `className` |
| `TextField` | Labelled text input or textarea with hint and errors | `label`, `hint`, `errors`, `multiline`, `endAdornment` (something inside the right end of a one-line field) |
| `SearchSelect` | A dropdown with a search box for long lists; sends the chosen value |
| `Select` | Labelled native select, single or multiple | `options`, `multiple`, `placeholder`, `errors` |
| `Checkbox` | Labelled checkbox | children as label |
| `Badge` | Small status label | `variant` neutral, accent, success, warning, error |
| `Card` | Bordered block | `as` |
| `Alert` | Message block | `variant` info, success, warning, error |
| `EmptyState` | Nothing to show | `title`, `action` |
| `Spinner` | Small loading indicator (buttons, lists, inline) | `label` |
| `PageLoader` | Full-width loader for pages: the logo outline draws itself. Waits 200ms before it shows. Used by the `loading.tsx` files and the platform layout | `label` |
| `Icon` | lucide icon with token sizes | `icon`, `size` |
| `CheckList` | Lines each with a green tick in a circle (Why choose cards, benefits) | `items`, `size` |
| `PlaceholderImage` | Missing image | |

## forms/

| Component | For |
|---|---|
| `SubmitButton` | Submit with pending state |
| `FormMessage` | Result message of a Server Action (`FormState`) |
| `PasswordField` | Password with optional rules checklist and an optional show/hide eye button (`revealable`) |
| `Honeypot` | Hidden bot trap field |
| `UploadField` | Direct upload with processing wait; puts the file id in a hidden field |

## layout/

| Component | For |
|---|---|
| `Container` | Page width (`content`, `narrow`, `form`) |
| `Navbar`, `Footer` | Site header and footer |
| `PageHeader` | Title block |
| `DirectoryHeader` | Header on a photo: centred title and breadcrumb (listings, About, Contact; `focus` top or center) |
| `AuthPage` | Narrow centred page for sign-in style forms |
| `AuthHeroPage` | The sign-in and registration pages: a full-width photo with a white card on the right that holds the form (`size="wide"` for the registration) |
| `Stepper` (forms/) | The progress of a multi-step form: numbered circles, finished steps ticked |
| `RolePicker` (auth/) | "Registering as": a picture card for each choice, as radio buttons |
| `CookieConsentBanner`, `CookieSettingsLink` | Cookie banner and reopen link |

## shared/

| Component | For |
|---|---|
| `UserAvatar` | Profile picture through `/media` with placeholder |
| `OrganisationLogo` | Logo through `/media` with placeholder; `variant` `avatar`, `card` or `large` |

## auth/ (module)

`LoginForm`, `RegisterForm`, `ForgotPasswordForm`, `ResetPasswordForm`, `ResendVerification`.

## Hooks (`src/hooks/`)

| Hook | For |
|---|---|
| `useRecaptcha` | reCAPTCHA v3 token (empty without a site key) |
| `useCaptchaAction` | `useActionState` that adds the token before the action runs |
| `useUpload` | Upload steps and progress |

## Added since phase 1

### forms/

| Component | For |
|---|---|
| `AddressField` (`SingleAddressField`, `PlaceSearch`) | Google place search with a plain-text fallback; typing after a pick clears the place id |
| `FullAddressField` | An address with its map: place search fills the lines, the person edits them, the address is looked up on the server (Geocoding) as it is typed, and a pin can be dragged when it is not found exactly. Used for the club, training ground and playing ground (`names` gives the form field names). Sends `placeId`, `latitude`, `longitude` and the one-line `mapAddress` |
| `PinMap` | A Google map with one draggable pin (click the map to move it); part of the address form, so it loads with the page |
| `RichTextEditor` | Bold, italic, lists and links; the server cleans the HTML again |
| `OrganisationSelect` | A dropdown with a search box of the published organisations of one type (hidden id field) |
| `OrganisationOrText` | One field: type to list the organisations on Offload and choose one, or leave what you typed as plain text; sends the id or the text, never both (player current club, club pathways) |

### shared/

| Component | For |
|---|---|
| `InfiniteList` | Loads the next page when the end scrolls into view, with a "Load more" fallback; cursor kept in the address |
| `DirectoryLayout`, `FilterPanel` | A listing body: filters in a column on the left (a button on small screens), results on the right |
| `ListingFilterForm` | The filter form of a listing: a GET form that applies a chosen option at once and typed text on Enter; `keep` values stay |
| `CheckboxFilter`, `FilterGroup`, `FilterSection` | Filter blocks: a titled checkbox list (scrolls when long), a titled group, a collapsible group. `titleStyle="label"` gives a checkbox list a title that looks like the label of a field, so it lines up with the selects and text fields |
| `ActiveFilters` | The result count with a removable chip for each filter in use (`src/lib/active-filters.ts`) |
| `DirectoryTabs` | Full-width tabs that are links: current one orange, others grey (list and Map; offers by who offers) |
| `ListingMap` | The Map tab of a listing: a pin for each result with a position, loaded only after the "maps" cookies are accepted (or on request) |
| `ProfileSection`, `FactList`, `ChipList`, `StatTile` | The building blocks of the player and organisation pages: a white block with a title and orange line, label and value pairs, grey pills, a figure with its label |
| `MapEmbed` | Address text, and the Google map only after the "maps" cookie category is accepted; by `placeId`, by `latitude` and `longitude` (a pin placed by hand), or a `query` text; `size="tall"` is the full-width contact page map without the address line |
| `RelativeTime` | "3 hours ago" with the full UK date on hover |

### gates/

`LoginRequired`, `VerificationRequired`, `SubscriptionRequired`: the text and next step when a section is not available.

### players/, organisations/, offers/, applications/

`PlayerCard`, `PlayerDirectory`, `PlayerFilters`, `PlayerProfileView` and the profile editor sections; `AddToBrand` (the button on a player profile for a brand manager), `BrandPlayers` (the brand's players with Remove), `PlayerBrands` (a player's requests to accept or decline and her brands) and `LinkActionForm` (one button for one brand-link action), all in `brands/`; `OrganisationLink` (logo with the name, clickable), `BrandLogoLink` (a brand logo in its own shape, the name as a tooltip) and `SocialLinks` (icon-only round buttons) in `shared/`; `PlayerPhoto` (the photo of the card and the profile: EQP and JIFF badges over the top, "Contract ending soon" and "Retired" banners across the bottom, top-aligned, placeholder when missing; `PlayerBadges`, `PlayerStatusBanners` in `badges.tsx`); `OrganisationCard`, `OrganisationDirectory`, `OrganisationFilters`, `OrganisationView` (header with logo and key facts, blocks below), `CoachCard` (photo or placeholder) and the organisation editor; `OfferCard`, `OfferView`, `OfferForm`, `ApplyBox`; `ManagerApplications`, `PlayerApplications`.

### messaging/ and notifications/

| Component | For |
|---|---|
| `MessageThread` | Open conversation with optimistic sending, live updates and catch-up after a reconnect |
| `ConversationList` | Conversations with unread dots, refreshed live |
| `MessageBadge`, `NotificationBell` | Navbar icons with unread counts that update live |
| `NotificationList` | Full notification history |

### Hooks added

| Hook | For |
|---|---|
| `useRealtime` (and `RealtimeProvider`) | One shared WebSocket; events by type; "Reconnecting…" banner |
| `useSection` | Result and field errors of one editor form |
| `usePlaceSearch` | Mounts Google's place search the first time a field is used |

### billing/

| Component | For |
|---|---|
| `PricingTable` | The pricing page: monthly / yearly switch and a coloured card for each kind of member (`src/content/pricing.ts`), with the buy button and the reason when buying is blocked |
| `SubscriptionPanel` | Plan, status, dates, invoices and the cancel, switch and portal actions |
| `RefreshWhile` | Refreshes the page until a condition is met (waiting for the Stripe webhook) |

### dashboard/ (module)

| Component | For |
|---|---|
| `DashboardMenu` | The dark dashboard sidebar with the user, icons and active item, built on the server from the viewer (`src/lib/dashboard-menu.ts`), with the waiting counts for staff; opens with a button on small screens. Icons are mapped in `menu-icons.ts` |
| `StartChecklist` | What a player or manager still has to do, with a progress bar and numbered steps (`src/lib/dashboard-start.ts`) |
| `VerificationPanel` | The email and identity document status with the upload form, on the right of the profile page of a player or manager |
| `StatGroup`, `RegistrationsChart` | Staff and manager statistics (`columns` of 2 or 3 figures per row): a tinted panel per group (`icon`, `tone` accent, secondary, success, warning from `tones.ts`) with a card per figure, and the weekly registrations chart |
| `StaffTable` (`Row`, `Cell`) | Plain table for staff lists; the server sorts, filters and pages |
| `Pager`, `FilterForm`, `TabNav` | Previous/Next with the total, a GET filter bar, tabs that are links |
| `QueueView`, `VerificationTable` | A verification list with search, sort and "Approve selected" |
| `ReviewDocuments` | Images inline, PDFs in a sandboxed frame, on the review page |
| `AuditTable` | Audit events, for the audit log and the timelines |
| `settings-forms` | The sections of account settings (email, password, sessions, newsletter, export, delete) |

### forms/ added in phase 6

| Component | For |
|---|---|
| `ActionForm` (`FormTextField`, `FormSelect`, `FormPasswordField`) | A form for one Server Action with a result message, field errors passed to the fields inside it, one submit button and an optional "are you sure" |
| `ContactForm` | The public contact form (honeypot, reCAPTCHA `contact`) |
| `NewsletterSignup` | The footer newsletter form: one email field, honeypot, reCAPTCHA `newsletter`; the answer is the same for every address |
| `NewsletterConfirmForm` | The page the confirmation link opens: the button that confirms the subscription, and optional first and last name (`askName`, only for a footer sign-up) |
| `AcceptInviteForm` (auth/) | A staff member sets a password from the invitation link |

`DetailsSection` (organisations/editor) takes an optional `staff` prop, so staff edit an organisation with the same fields; files stay as they are.

### content/ (module)

| Component | For |
|---|---|
| `LegalPage`, `InlineText` | Legal pages from `src/content/legal.ts`; `**bold**` and `[text](https://…)` in a line of site text |
| `ContentTabs` | Keyboard-friendly pill tabs above a panel (two by two on a small screen); all panels share one cell so the height does not change |
| `LeagueTable` | The leagues of one country: a card per league with the season and a chip per team (`splitTeams` in `src/content/leagues.ts`) |
| `SectionTitle`, `TitleBar` | A centred capitals title with the orange line under it (home, contact); `TitleBar` alone sits under left-aligned titles |
| `BenefitsTabs` | The home page benefits: a tab block with an icon for each audience beside a white panel with a `CheckList` |
| `TestimonialCarousel`, `TestimonialCard` | The home page testimonials: three side by side on a large screen, one at a time on a small one (swipe, buttons, dots); the card is one quote with its author |
| `home-sections` | The sections of the home page; their text is in `src/content/home.ts` and `src/content/leagues.ts` |

The `on-dark` utility turns the text styles white inside a dark block; `fill-parent` fills a positioned parent.
