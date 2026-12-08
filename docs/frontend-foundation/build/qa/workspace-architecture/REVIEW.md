# Workspace architecture review

The sticky top bar spans the full viewport. The sidebar begins below it, and each route keeps its title and local actions in the content. Section navigation uses a 1px active underline on a single full-width divider. The Deals view switch retains its mobile selector, and the Deal record keeps the active section visible beside its overflow and Sidebar controls.

Headless Chromium passed all 16 combined checks across Agents, Jobs, Deals and a Deal record at 1440 and 390 in light and dark. The checks covered one visible page heading, full-width stable top-bar geometry, no overlap with the sidebar, and fitting section navigation. The 13 shell interaction checks also passed. TypeScript, ESLint, Stylelint and the production Vite build passed.

The first desktop shell review caught Home behind the top bar. The verified build positions the fixed sidebar below the bar and shows Home completely at desktop widths. Mobile Jobs retains its scrollable data table as the next layout migration item.

[Agents desktop](agents-1440-light.png) · [Agents mobile](agents-390-dark.png) · [Deals desktop](deals-1440-dark.png) · [Deal record mobile](deal-390-light.png) · [Mobile tab overflow](deal-more-390-dark.png)
