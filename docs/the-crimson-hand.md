# The Crimson Hand: setup walkthrough

The Crimson Hand is the second bot. It used to be called The Council, and that is
still its name inside the code: its environment variables start `COUNCIL_`, its
database tables start `Council`, and it is registered with `npm run council:register`.

It works like The Engine (points, then a request, then an approval), with one
difference: **each division has its own ladder, its own points and its own
reviewers.**

```
Hands of the O5          ┐ handpicked, never on a ladder
Scarlet Representative   ┘
 ├─ Clerical      LR → MR → HR
 ├─ Operational   LR → MR → HR
 └─ Judicial      HR
      ├─ Judicial Enforcers    ─┐ the top rank of either promotes
      └─ Judicial Legislators  ─┘ into the lowest Judicial HR rank
```

It runs from the same website as The Engine, so there is still nothing to install.
Many steps match [the-engine.md](the-engine.md). Where they do, this guide points
you there and only lists what changes.

---

## Part 1: Create a second Discord application

Follow **Parts 1 and 2 of the-engine.md**, with two changes:

- Name the application `The Crimson Hand`.
- Use the **Server ID of the new server**.

It must be a new application. Reusing The Engine's would make one bot answer both
servers.

## Part 2: Add the four values

In `.env.local` **and** on Vercel (Settings → Environment Variables):

```
COUNCIL_APP_ID="..."
COUNCIL_PUBLIC_KEY="..."
COUNCIL_BOT_TOKEN="..."
COUNCIL_GUILD_ID="..."
```

These sit alongside The Engine's `DISCORD_*` values. Don't overwrite those.

Then deploy (`git push`) so Vercel picks the values up. Changes to variables only
take effect on the **next** deployment.

✅ **Check:** in PowerShell, `POST https://YOURDOMAIN/api/discord/council/interactions`
returns **401**. See Part 5 of the-engine.md for the exact command.

## Part 3: Invite it, register commands, connect it

1. **Invite** the bot to the new server. Use the invite link from Part 6 of
   the-engine.md, but with The Crimson Hand's App ID.
2. **Register the commands:**
   ```
   npm run council:register
   ```
   ✅ You should see `/points /leaderboard /promote /division /shift /announce /crimson /security` listed.
3. **Connect it:** in the developer portal, open The Crimson Hand → General Information →
   **Interactions Endpoint URL** →
   `https://YOURDOMAIN/api/discord/council/interactions` → Save.
4. **Move The Crimson Hand's role above every rank role and division role** in Server
   Settings → Roles. If you skip this, approvals fail, but the bot tells you why.
   Keep it **below every staff role**: anything beneath the bot is what a stolen
   bot token could hand out. It may run with Administrator, but it switches itself
   off if its role has any other dangerous permission without Administrator (see
   [Security](#security-anti-nuke)).

**Other servers.** The Crimson Hand works in any server it is invited to. Each
server has its own settings, ranks, points and lockdown, and is set up with the
same `/crimson setup` steps. Commands are registered globally, so a new server can
take up to an hour to see them. For anyone else to invite it, turn on
**Public Bot** in the developer portal (Bot tab).

---

## Part 4: Server-wide roles

```
/crimson setup hands_role:@Hands of the O5 scarlet_role:@Scarlet Representative announce_channel:#promotions
```

| Option | What it does |
|---|---|
| `hands_role` | Full control of the bot, including all configuration |
| `scarlet_role` | Can review, assign and award points in **every** division, and post announcements |
| `announce_channel` | Optional. Approved promotions are announced here |
| `member_role` | Optional. Once set, only people with this role (or a division role the bot knows) can use the bot |
| `points_webhook` | Optional. A public log of every point change, set up the same way as in The Engine |
| `security_channel` | Where lockdowns and settings changes are reported. Make it admin-only |

Server administrators always keep full access, so you can't lock yourself out.
Only a server administrator can set `hands_role` or `security_channel`.

## Part 5: Set up each division

Run this once per division. Each option is optional, so you can come back and change
one at a time.

```
/crimson division division:Clerical hr_role:@Clerical HR staff_role:@Clerical MR review_channel:#clerical-promotions division_role:@Clerical
```

| Option | What it does |
|---|---|
| `hr_role` | The division's HR. Approves its promotions, assigns and transfers members into it, awards its points |
| `staff_role` | Can award and remove points in this division only |
| `review_channel` | Where this division's promotion requests are posted |
| `division_role` | Optional. A role everyone in the division wears. It is given on assignment and removed on transfer |

Do this for **Clerical**, **Operational** and **Judicial**, then for **Judicial
Enforcers** and **Judicial Legislators**.

For the two Judicial subdivisions, `hr_role` and `review_channel` can be left empty:

- **Judicial HR automatically reviews both subdivisions.**
- A subdivision without its own review channel uses Judicial's channel.

You will usually only set a `staff_role` and a `division_role` for them.

Check everything with `/crimson settings`.

## Part 6: Build the ladders

Each rank belongs to exactly one division. Add them cheapest first. `band` is only a
label (LR/MR/HR) for display. The order comes from the points.

```
/crimson rank add division:Clerical role:@Clerical Cadet points:0 band:LR
/crimson rank add division:Clerical role:@Clerical Officer points:100 band:MR
/crimson rank add division:Clerical role:@Clerical Director points:300 band:HR

/crimson rank add division:Judicial Enforcers role:@Enforcer points:0 band:LR
/crimson rank add division:Judicial Enforcers role:@Senior Enforcer points:150 band:MR

/crimson rank add division:Judicial Legislators role:@Clerk of Law points:0 band:LR
/crimson rank add division:Judicial Legislators role:@Legislator points:200 band:MR

/crimson rank add division:Judicial role:@Magistrate points:400 band:HR
/crimson rank add division:Judicial role:@High Justice points:600 band:HR
```

Rank applications work as they do in The Engine: add `form:https://forms.gle/...`
to a rank.

Check the ladders with `/crimson rank list`. It shows every division, and notes that
the top Enforcer and Legislator ranks lead into Judicial.

> **Do not add Hands of the O5 or Scarlet Representative as ranks.** They are
> handpicked, and the bot refuses them.

---

## How it works day to day

1. **Assign.** A division's HR runs `/division assign user:@someone division:Clerical`.
   The member now climbs the Clerical ladder.
2. **Earn.** `/points add user:@someone amount:25` awards points **in their current
   division**. Only that division's staff or HR (or Scarlet or Hands) can do it.
3. **Request.** The member runs `/promote request`. The panel goes to *their
   division's* review channel.
4. **Decide.** Only that division's HR (or Scarlet or Hands) can press Approve or
   Deny. Anyone else is refused privately.

### From Enforcers or Legislators into Judicial HR

When a member at the **top** Enforcer or Legislator rank has enough points, running
`/promote request` asks for the **lowest Judicial rank**. The panel says
*Judicial Enforcers → Judicial* and goes to Judicial's review channel. Approving it:

- gives them the Judicial rank and removes their old one,
- swaps their division role (Enforcers → Judicial),
- moves them into Judicial, **taking their points with them**.

### Transfers

`/division assign` on someone already in another division transfers them. Only
someone with authority over **both** divisions can do this, which in practice means
Scarlet or Hands. That stops one division's HR taking members from another.

On a transfer, the member loses the old division's rank and division roles, and any
open request is withdrawn. Their points and rank in the old division are **kept**. If
they are ever moved back, the bot restores both.

`/division info user:@someone` shows their current division and their standing in
every division they have served in.

### Shifts

Members earn points for time on duty as well as from awards. Only members in a
division can go on shift, and the points are paid into the division they started
the shift in.

- **`/shift manage`** opens your shift panel, with **Start**, **Pause** (it becomes
  **Resume** while you are on break) and **End**. Time on break does not count.
  The panel also shows your all-time shift count, total and average time, and the
  points your shifts have earned.
- **`/shift active`** lists everyone on shift now and how long they have been on.
- **`/shift admin user:@someone`** opens the same panel for HR, with **Start**,
  **End**, **Add time**, **Set time** and **Delete**. Time can be typed as `90`,
  `1h30m` or `1:30`. Deleting throws the shift away without paying any points, and
  asks you to confirm first.

When a shift ends, its length is turned into points:

| Time on shift | Points |
|---|---|
| Under 10 minutes | 0 |
| 10 – 17 minutes | ½ |
| 18 – 35 minutes | 1 |
| 36 – 54 minutes | 2 |
| 55 – 60 minutes | 4 |
| Past an hour | 4, plus 1 for every 10 more minutes (a block counts from its 8th minute), plus a bonus 2 once a second full hour is served |

So 70 minutes is 5 points and 2 hours is 12.

#### Double points

A Scarlet Representative (or the Hands of the O5, or a server administrator) can
run a double-points event:

- **`/shift double start duration:2h`** turns it on for as long as you set, with
  no upper limit. Time can be typed as `90`, `2h`, `1h30m` or `1:30`. The bot posts a notice in the channel
  saying when it ends. Running it again while it is on replaces the end time.
- **`/shift double end`** turns it off early.

While it is on, every shift that **ends** before the end time pays **2×** the
table above, in every division. A shift that is still running when the window
closes is paid normally, so members should end their shifts in time. The shift
panels and `/shift active` show the end time while it is on. Doubled payouts are
marked "(2× points)" in `/points history` and the public points log, and each
start or early end is reported to the security channel. It does not double
points added by hand with `/points add`, and it cannot be started during a
lockdown. Shift payouts appear in `/points
history` and the public points log like any other award.

Because of the half point, points can be decimals. `/points add`, `remove` and
`set` accept them too (for example `amount:0.5`).

---

## Security (anti-nuke)

The Crimson Hand has the same protection as The Engine. Read
[Security in the-engine.md](the-engine.md#security-anti-nuke) for the full
picture, including the steps only you can take in Discord. In short:

- It never hands out a rank role or **division role** that has Administrator, Ban,
  Kick, Manage Channels or any other server-control permission, and it re-checks
  every time it hands one out.
- It stops working if its own role has more than Manage Roles from that list.
- It only answers this server, and refuses requests older than five minutes.
- **`/security lockdown`** freezes every role, point and settings change.
  Scarlet Representatives, the Hands of the O5 and server administrators can use
  it. **Only server administrators can `/security unlock`.**
- It locks itself if one person, within 10 minutes, goes past **10 division moves**
  (assign, transfer or remove), **15 point removals or resets** (including
  deleting or re-timing a shift), or **5 announcements**. Server administrators
  are not counted.
- **`/security status`** checks your setup and turns green when nothing needs
  fixing.

---

## Command reference

| Command | Who |
|---|---|
| `/points add / remove / set user amount [reason]` | That division's staff or HR, Scarlet, Hands |
| `/points history user [division]` | Same |
| `/points check [user] [division]` | Anyone |
| `/leaderboard [division]` | Anyone. Defaults to your own division |
| `/promote request` | Anyone in a division |
| `/promote list [division]` | Reviewers. Shows only the divisions you can review |
| `/division assign user division` | That division's HR (and the old division's HR, for a transfer), Scarlet, Hands |
| `/division remove user` | Their division's HR, Scarlet, Hands |
| `/division info [user]` | Anyone |
| `/shift manage` | Anyone in a division |
| `/shift active` | Anyone |
| `/shift admin user` | Their division's HR, Scarlet, Hands |
| `/shift double start duration`, `/shift double end` | Scarlet, Hands |
| `/announce channel [colour]` | Scarlet, Hands |
| `/crimson setup`, `/crimson division`, `/crimson rank …`, `/crimson settings` | Hands (`hands_role` and `security_channel`: server administrators) |
| `/security lockdown [reason]`, `/security status` | Scarlet, Hands |
| `/security unlock` | Server administrators only |

## Troubleshooting

Everything in The Engine's troubleshooting table applies, with `COUNCIL_*` in place
of `DISCORD_*` and `npm run council:register` in place of `npm run bot:register`.
Problems specific to The Crimson Hand:

| What you see | Fix |
|---|---|
| "…has no review channel" | `/crimson division` for that division (or, for a subdivision, for Judicial) with `review_channel` |
| "You have not been assigned to a division yet" | Their HR runs `/division assign` |
| "…has no ranks yet" | `/crimson rank add` for that division |
| A rank moved to the wrong division | A role can only sit on one ladder. Run `rank add` again with the right division |
| "…is in lockdown" | Check the security channel for why, then a server administrator runs `/security unlock` |

## Where the code lives

| Path | What it is |
|---|---|
| [`src/app/api/discord/council/interactions/route.ts`](../src/app/api/discord/council/interactions/route.ts) | The endpoint Discord talks to |
| [`src/lib/council/divisions.ts`](../src/lib/council/divisions.ts) | The five divisions and how they connect |
| [`src/lib/council/permissions.ts`](../src/lib/council/permissions.ts) | Who can act in which division |
| [`src/lib/council/ranks.ts`](../src/lib/council/ranks.ts) | The ladders and the Enforcers/Legislators → Judicial step |
| [`src/lib/council/shift-points.ts`](../src/lib/council/shift-points.ts) | How shift time turns into points, and the double-points multiplier. Change the table here |
| [`src/lib/council/shifts.ts`](../src/lib/council/shifts.ts) | Starting, pausing, adjusting and ending shifts |
| [`src/lib/council/command-defs.ts`](../src/lib/council/command-defs.ts) | The command list. Edit it, then run `npm run council:register` |

The tables are all prefixed `Council` and are separate from The Engine's.
