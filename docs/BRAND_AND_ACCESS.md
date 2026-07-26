# CCSF Office brand, access, and navigation decision

Status: Phase 1 working decision, pending formal institutional brand approval.

## Institutional identity

- Product name: **CCSF Office**
- CCSF name: **Community Campus Safety Forum**
- Institution: **Tshwane University of Technology (TUT)**
- Product strapline: **Safer campuses through coordinated action**

The application uses a text-only CCSF mark. It does not copy, redraw, or bundle
the official TUT logo. The TUT Corporate Identity Manual makes Corporate
Affairs & Marketing the custodian of the institutional identity and requires
approval before designed items are published. It also controls distribution of
official logo assets.

The Phase 1 shell is therefore suitable for pilot review, but the final logo and
any externally published institutional branding must be approved by the TUT
brand custodian.

Reference:
[TUT Corporate Identity Manual](https://jupiter.tut.ac.za/staffportal/file_store/files/54/cimanualversionmarch2017.pdf)

## Colour and typography

The manual defines red as the dominant institutional colour, with blue as the
supporting colour and gold as part of the full-colour identity.

| Token                 | Value     | Use                                                |
| --------------------- | --------- | -------------------------------------------------- |
| Institutional red     | `#F5002F` | Brand accents and the text-only mark               |
| Accessible action red | `#C8102E` | Buttons, links, focus states, and normal-size text |
| Institutional blue    | `#0055C9` | Supporting accents and information                 |
| Institutional gold    | `#FFB300` | Small highlights only                              |
| Institutional navy    | `#003B7A` | Application sidebar and high-contrast surfaces     |

The action red is intentionally darker than the print-derived institutional red
to maintain stronger contrast with white text. Red, blue, and gold must not be
used to reconstruct or imply an unofficial TUT logo.

The application uses Arial with Helvetica and system sans-serif fallbacks.
Headings use bold weight and compact tracking; body text uses regular weight.

## Information architecture

The same primary destinations are used on desktop and mobile:

1. Overview
2. Documents
3. Mail Centre
4. Voice Notes
5. Contacts
6. Settings

Desktop uses a persistent operational sidebar. Mobile uses four high-frequency
bottom-navigation destinations and a labelled `More` drawer containing the
complete set. The active workspace and current membership role remain visible
in both layouts.

## Workspace roles

Roles are server-backed membership records in `public.workspace_members`. They
must never be inferred from editable user metadata.

| Role          | Operational boundary                                                                     |
| ------------- | ---------------------------------------------------------------------------------------- |
| Viewer        | Read workspace content; cannot create, edit, send, or administer                         |
| Member        | Create and manage operational content                                                    |
| Administrator | Member capabilities plus workspace settings, integrations, and membership administration |
| Owner         | Full authority, including billing and destructive workspace actions                      |

The TypeScript permission vocabulary is tested against this ordering. Supabase
RLS remains the final authorization boundary; hiding an interface control is
not a substitute for server authorization.

## Authentication decision

- Existing users may continue signing in with their current password.
- New registrations and password changes require at least 12 characters,
  lowercase, uppercase, a number, and a symbol.
- TOTP authenticator MFA is opt-in and available from Security settings.
- Accounts with a verified factor must complete an AAL2 challenge after their
  first-factor sign-in.
- Password recovery completes on the dedicated reset route.
- Leaked-password checking remains unavailable on the Supabase free plan.

No Phase 1 database migration is required. The existing role enum, membership
table, RLS policies, and Supabase Auth factor storage remain the source of
truth.
