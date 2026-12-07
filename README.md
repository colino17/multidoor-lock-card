# Multidoor Lock Card
A Home Assistant lock card that allows from multiple locks and also shows door open/closed statuses.


# Door Lock Card

One card that shows any number of doors. Each row combines a lock entity with an optional door open/closed sensor, with the same bright/soft pill styling as the Valetudo vacuum card. Single file, no build step.

## Install
Copy `door-lock-card.js` into your repo (or `/config/www/`) and add it as a dashboard resource (JavaScript Module), the same way as the vacuum card. If it lives in the same HACS repo, add a second entry to `hacs.json` only if you split repos; HACS loads one file per repo.

## Config
```yaml
type: custom:door-lock-card
title: Doors            # optional
pill_style: bright      # bright (default) or soft
doors:
  - name: Front Door
    lock: lock.front_door
    door: binary_sensor.front_door_state
  - name: Main Door
    lock: lock.main_door
    door: binary_sensor.main_door_state
```
`name` and `door` are optional. Without a door sensor the status shows just Locked or Unlocked.

## States
| Door sensor | Lock | Color | Status text | Badge icon |
|---|---|---|---|---|
| Closed | Locked | green | Closed (Locked) | lock |
| Closed | Unlocked | amber | Closed (Unlocked) | lock-open-variant |
| Open | Unlocked | red | Open (Unlocked) | door-open |
| Open | Locked | red, pulsing, with banner | Open (Locked) | alert-outline |
| any | Locking / Unlocking | amber | Locking… | lock-clock |
| any | Jammed | red, pulsing, with banner | Jammed | lock-alert |
| any | Unavailable | grey | Unavailable | lock-question |

The button on the right says Unlock when the lock is locked and Lock otherwise. It calls `lock.lock` or `lock.unlock` and stays disabled while the lock is changing state. Tapping the badge or the name opens the lock's more-info dialog.
