# ResQBD Mission Control

Build the frontend web application for ResQBD (Emergency Incident & Volunteer Dispatch System) connecting with the backend API running at http://localhost:5000/api and Socket.io at http://localhost:5000.

Requirements:
1. Role-based routing and interfaces:
   - Citizen Portal: Quick Emergency SOS report form (incident type, severity, GPS geolocation / map pin picker, description, contact), My Incidents tracking list with status stepper (REPORTED -> PRIORITIZED -> MATCHING -> ASSIGNED -> EN_ROUTE -> ON_SCENE -> RESOLVED), cancel incident.
   - Volunteer Dashboard: Availability toggle (online/offline), background location updates, incoming assignment offer modal with countdown timer and accept/decline buttons, active assignment tracking with status updater (EN_ROUTE -> ON_SCENE -> COMPLETED) and navigation directions link.
   - Admin Mission Control: Overview metrics (open incidents, active/verified volunteers, response times), live interactive map showing incidents (color-coded by priority/severity) and volunteer markers, incident rematch/close, user and volunteer management, scoring configuration view.
2. Demo Role Switcher:
   - A quick switcher in the header to easily login/switch between Admin (01700000000 / Admin@12345), Citizen (01810000001 / Citizen@123), and Volunteer (01710000001 / Volunteer@123) for seamless testing.
3. Real-time updates:
   - Socket.io integration with events (incident:created, incident:updated, assignment:updated, notification:new).
4. Audio & visual alerts for emergency offers and priority score breakdown display.
5. Bilingual toggle (English and Bengali).

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/458a4a82-d94a-4d66-aba4-cbb75b257539).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
