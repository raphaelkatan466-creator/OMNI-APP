# OMNI cloud backend - setup checklist

## What the backend prepares

This migration prepares Supabase Auth, private cross-device saves, private profile-photo storage, public pseudonymous community channels, replies, reactions, notifications, friend requests, blocks, reports, staff moderation, weekly challenges, friend challenges and recent community score submissions.

IMPORTANT: the repository is a static GitHub Pages app. The backend is not live until a Supabase project is connected, this migration is applied, Auth is configured, and the public project URL plus publishable key are added to the app configuration.

## Before enabling sign-ups

1. Connect the Supabase integration to ChatGPT, then select or create the OMNI Supabase project.
2. Apply supabase/migrations/202612120001_omni_platform.sql to that project.
3. Set the Site URL to https://raphaelkatan466-creator.github.io/OMNI-APP/.
4. Add that same URL to the allowed Auth redirect URLs.
5. Keep email confirmation enabled. Configure a reliable SMTP sender before inviting real users.
6. Enable Realtime for omni_messages (the migration adds it to supabase_realtime when that publication exists).
7. Review Database > Policies and run the Supabase database policy tests before inviting users.
8. Add only the Project URL and the publishable key to omni-presence-config.js. Never add a secret key, service-role key, database password or admin token to browser code.
9. Add the owner's user UUID to public.omni_staff_roles with role admin using the SQL Editor. Do not expose this role assignment in the browser.

## Auth and community safety

- Users sign in with email, but only their OMNI pseudonym and game-avatar emoji appear in community pages.
- Email addresses are not displayed to other players.
- Community messages are text-only, limited to 500 characters, and the database rejects obvious links and email addresses.
- There is no direct/private messaging in this first community version.
- Users can block accounts and report messages. Moderation tools are available only to explicitly assigned staff.
- Profile photos remain private to the account owner and are stored in a private bucket.
- Never publish names, addresses, schools, phone numbers, exact locations, passwords or private photos in community channels.

## Score and currency honesty

Score submissions from browser games are labelled UNVERIFIED. They do not award Points OMNI, unlock items or qualify as official records. Client-side game state can be edited. Official leaderboards and rewards require server-side score verification and a trusted game-result service.

## Local data and cloud conflict

The app offers an explicit choice when local and cloud saves both exist: keep the local device save in the cloud, or restore the cloud save to the current device. It must not overwrite one copy silently.

## Not active until the project is configured

- Real sign-up/sign-in and email confirmation.
- Cross-device save sync and private photo transfer.
- Live community feeds, reactions, notifications, friends and challenges.
- The live presence counter.
- Staff moderation operations.

No UI should claim these functions are live while the configuration is empty or the backend has not been migrated.
