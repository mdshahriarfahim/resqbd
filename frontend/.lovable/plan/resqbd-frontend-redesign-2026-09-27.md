# ResQBD Frontend Redesign

## Goal
Rebuild the current ResQBD interface to closely match the supplied emergency-response mockup across desktop and mobile, while preserving the existing REST API, authentication, Socket.io refresh, geolocation, audio alerts, bilingual support, and demo-role switching.

## Visual direction
- Use a clean light workspace with deep slate-navy navigation and branded areas, emerald primary actions, and restrained red/orange/amber/blue emergency states.
- Use compact, professional typography, thin borders, low-radius cards, clear data hierarchy, and Lucide emergency icons matching the reference.
- Replace the current dark-only presentation with a polished light operational interface; keep dark navy for the header, sidebars, auth branding, and home banner.
- Build responsive desktop, tablet, and phone layouts with collapsible navigation, scroll-safe tables and steppers, and touch-friendly controls.

## Screens and flows
1. **Home (`/`)**
   - Add the branded banner, metric callouts, emergency-category cards, five-step process, role-aware emergency actions, and full footer.
   - Keep quick demo sign-in available from the header and retain the working login flow in a refined auth area.

2. **Emergency reporting and citizen tracking (`/citizen`)**
   - Present SOS reporting as a four-step wizard: Incident, Location, Details, Review.
   - Add icon-based category selection, severity pills, upload dropzone presentation, GPS/map controls, validation, review summary, and submission feedback.
   - Restyle “My Incidents” into incident summaries, a full detail state, required-response badges, responder assignments when supplied, priority breakdown, and a timestamped tracking timeline using existing incident data.

3. **Live emergency map**
   - Add a dedicated map-focused view available from authenticated navigation, with search, incident/responder filters, color-coded markers, selected-incident preview, and legend.
   - Continue lazy-loading Leaflet and sourcing all markers from existing API endpoints.

4. **Volunteer dashboard (`/volunteer`)**
   - Add the reference-style sidebar, welcome/status band, four summary metrics, emergency alert list, and detailed active-assignment workspace.
   - Preserve availability, GPS sharing, offer countdown, siren, Accept/Decline, directions, and status progression.

5. **Admin dashboard (`/admin`)**
   - Add responsive sidebar navigation and an overview with four primary metrics, emergency-type donut visualization, responder status, live-map widget, and recent-incidents table.
   - Retain incident controls, volunteer verification, user activation, score configuration, and their existing API calls in dedicated dashboard sections.

6. **Notifications and incident detail/tracking**
   - Expand notifications into a full filterable center with All, Alerts, Updates, and System categories while retaining the compact header popover.
   - Add reusable incident-detail and timeline presentations so citizen, volunteer, map, and admin views share consistent status, score, responder, and time information.

7. **Authentication presentation**
   - Restyle signed-out login into the reference split layout with a navy branded panel and clean form panel.
   - Include a register presentation only where supported by the external API; do not invent or alter backend contracts.

## Shared components
- Create reusable app shell, sidebar, emergency icon, metric card, category selector, notification list, incident detail, timeline, and map-toolbar components.
- Update shared badges, panels, buttons, form controls, dialogs, empty/loading/error states, and map styling to the new design tokens.
- Keep the demo Admin / Volunteer / Citizen switcher, language toggle, live connection indicator, notifications, and API URL settings accessible in the header on every screen.

## Technical details
- Preserve `src/lib/auth.tsx` as the single source for authentication and Socket.io cache invalidation.
- Preserve `src/lib/api.ts` and its default `http://localhost:5000/api` behavior; no backend or payload contract changes.
- Keep Leaflet behind the existing client-only lazy boundary to avoid server-rendering failures.
- Extend translations for all newly visible labels in both English and Bengali.
- Use semantic Tailwind v4 tokens in `src/styles.css`; no hardcoded visual color values in page components.
- Keep every content route’s unique title, description, Open Graph metadata, and Twitter card metadata.

## Validation
- Verify current API-dependent signed-out/error states without changing integration behavior.
- Exercise demo-role sign-in, citizen reporting, volunteer offers/actions, admin sections, language switching, notification controls, and map filtering when the local API is available.
- Check desktop at 1280px and representative mobile widths for clipping, overlap, navigation access, modal fit, maps, tables, and timeline readability.
- Confirm the latest preview build and browser console are clean.
