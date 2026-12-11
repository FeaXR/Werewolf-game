# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
The moderator of an in-person game of Werewolf (Mafia). Built first for the owner's own friend group at casual game nights, and open to any other moderator who finds it. The moderator usually holds a phone (sometimes a laptop) at the table, with players sitting close enough to glance at the screen, and has to track names, roles, deaths, status effects, and turns while also running the conversation.

## Product Purpose
A single-page moderator board that replaces paper notes: it tracks who is playing, each player's role, who is dead, which status effects are active and for how long, and which turn it is. It can deal roles randomly and pass the phone around so each player sees only their own role. Success is a moderator who never loses track of the game and never slows the table down.

## Positioning
Fast at the table, keeps secrets safe, fully customizable for house roles, and works anywhere: no account, no install, offline, any device. Custom roles and effects (for example Chupakabra, Vacuum salesman, Has Vacuum) are first-class, not an afterthought.

## Operating Context
Used live during a social game, often in dim rooms, one-handed on a phone, with players nearby who must not see roles. Features that support this: Hide roles (blur), pass-the-phone reveal, day timer with alarm and vibration, keep-screen-on (Wake Lock), undo toasts, autosave. Games move between devices with share links and JSON export/import. Installable as a PWA and works offline.

## Capabilities and Constraints
- Plain static site: one HTML file, one stylesheet, plain JavaScript files. No build step, no dependencies, no server. Must stay that way.
- Hosted on GitHub Pages from `main`.
- Data lives in `localStorage` only (`werewolf-game`, `werewolf-prefs`, `werewolf-setups`); nothing is sent anywhere.
- Responsive: on narrow screens each player becomes a card.
- Terminology: players, roles, status effects (1 turn or whole game), turns, deal, saved setups, role tally.

## Brand Commitments
- Name: "Werewolf Moderator" (short name "Werewolf").
- Must keep following the device's light/dark setting.

## Evidence on Hand
- Feature list and how-to in `README.md`.
- App icons in `icons/`.
- No testimonials, usage numbers, or press; do not invent them.

## Product Principles
1. Never slow the moderator down: every mid-game action is one quick tap.
2. Secrets stay secret: nothing on screen should give roles away to a glancing player.
3. The group's own rules come first: house roles and effects are as easy to use as the defaults.
4. Zero friction to start: no account, no install, works offline on whatever device is at hand.
