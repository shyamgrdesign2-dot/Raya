# Shell route sweep

The Chromium layout check covered 101 routes at 1440, 1366, 1280, 1180, 1024, 768 and 390px in both themes. The first sweep passed 1,402 of 1,414 cases. All findings came from the Automations collection and identified long button labels wrapping.

The Automation card keeps the complete title in its accessible name and title disclosure. The title control uses a single visible line. Status moved beside the title and the footer holds the action and vertical overflow. The corrected route passed all 14 targeted breakpoint and theme cases. See [the corrected layout matrix](automation/layout.json) and [desktop light](automation/automations-1440-light.png) or [mobile dark](automation/automations-390-dark.png).
