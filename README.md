# Multidoor Lock Card
A custom lock card for [Home Assistant](https://www.home-assistant.io/) that displays multiple locks and also shows door open/closed statuses.

## How to Install
1. Open the "Marketplace" from Home Assistant Settings.
2. Choose the "Add from link" option in the top right and add "https://github.com/colino17/multidoor-lock-card"
3. Install the newly added card in the same manner as any other Marketplace item.

## How to Configure
All settings can be configured via the UI, or via YAML. An example of the latter is below:

```yaml
type: custom:multidoor-lock-card
# TITLE IS OPTIONAL
title: Doors
# CHOOSE EITHER "bright" (DEFAULT) OR "soft" THEMING FOR PILLS AND ERROR MESSAGES
pill_style: bright
# PROVIDE A LOCK AND A DOOR SENSOR FOR EACH DOOR
doors:
  - name: Front Door
    lock: lock.front_door
    door: binary_sensor.front_door_state
  - name: Main Door
    lock: lock.main_door
    door: binary_sensor.main_door_state
```

## Screenshots
<img width="523" height="150" alt="Screenshot_2026-12-07_16-56-53" src="https://github.com/user-attachments/assets/d64ad6c9-0b36-4ff2-988f-6712114f6ea3" />

## Disclosure
Claude was heavily used to assist the development of the subject code.
