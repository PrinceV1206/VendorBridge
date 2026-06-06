# VendorBridge — Product Requirements Document v2.0
**Hackathon:** Udoo · **Build Tool:** Bolt / Lovable / Windsurf (Vibe Coding)
**Last Updated:** June 2026 · **Status:** Ready to Paste

---

> **HOW TO USE THIS PRD WITH A VIBE CODING TOOL**
> Paste Section 0 first as your "Initial Prompt" to set the foundation.
> Then paste each subsequent Section one at a time as follow-up prompts.
> Each section is self-contained and tells the AI exactly what to build next.
> When an error occurs, paste the error message directly and say "fix this."

---

## SECTION 0 — INITIAL PROMPT (Paste This First)

```
Build a full-stack Procurement & Vendor Management ERP web app called "VendorBridge".

TECH STACK:
- React 18 + Vite
- TailwindCSS (dark theme by default)
- shadcn/ui for components
- Zustand for state management
- Recharts for charts
- React Router v6 for routing
- React Hook Form + Zod for forms
- react-hot-toast for notifications
- lucide-react for icons
- jsPDF + html2canvas for PDF export
- date-fns for date formatting

DESIGN LANGUAGE — PREMIUM DARK THEME:
- Background: #0A0F1E (near-black navy)
- Surface cards: #111827 with border: 1px solid rgba(255,255,255,0.08)
- Glassmorphism cards: background rgba(255,255,255,0.05), backdrop-filter blur(12px)
- Primary accent: #6366F1 (Indigo-500)
- Primary hover: #4F46E5 (Indigo-600)
- Success: #10B981 (Emerald-500)
- Warning: #F59E0B (Amber-500)
- Danger: #EF4444 (Red-500)
- Info: #3B82F6 (Blue-500)
- Text primary: #F9FAFB
- Text secondary: #9CA3AF
- Font: Inter (import from Google Fonts)
- Sidebar: #0D1117, width 240px collapsible to 64px
- Top header: 64px, background rgba(10,15,30,0.8), backdrop-filter blur(20px), sticky
- Border radius: 12px for cards, 8px for buttons/inputs
- All buttons have subtle hover glow: box-shadow 0 0 20px rgba(99,102,241,0.3) on hover
- Smooth transitions: transition all 200ms ease

LAYOUT:
- Fixed left sidebar + fixed top header + scrollable main content
- Main content max-width: 1400px, padding: 24px

ROLES (store in Zustand auth store):
- admin
- procurement_officer  
- manager
- vendor

SEED DATA: On app first load, populate localStorage with realistic mock data:
- 4 users (one per role)
- 8 vendors
- 6 RFQs (mix of statuses)
- 14 quotations
- 4 approvals
- 5 purchase orders
- 4 invoices
- 60 activity log entries

Start by building the folder structure, the design system (globals.css with CSS variables), the Zustand stores, the seed data file, and the auth context. Do not build any pages yet.
```

---

## SECTION 1 — AUTH PAGES

```
Build the Login, Register, and Forgot Password pages for VendorBridge.

ROUTE STRUCTURE:
/ → redirect to /login if not authenticated, else /dashboard
/login
/register
/forgot-password

LOGIN PAGE LAYOUT:
- Full viewport split screen
- LEFT PANEL (45% width, hidden on mobile):
  - Background: deep indigo-to-purple gradient with subtle animated mesh/aurora background
  - Large white VendorBridge wordmark logo (use a shopping-cart + lightning bolt SVG icon)
  - Tagline: "Procurement. Simplified. Powerful."
  - 3 feature bullet points with checkmark icons:
    ✓ End-to-end vendor management
    ✓ Smart quotation comparison  
    ✓ One-click PO & invoice generation
  - Bottom: "Trusted by 500+ procurement teams"
- RIGHT PANEL (55% width):
  - Dark background #0A0F1E
  - Centered card: max-width 420px, glassmorphism style
  - "Welcome back" H1 in white
  - "Sign in to continue to VendorBridge" subtitle in gray
  - Email input with mail icon prefix
  - Password input with lock icon, show/hide toggle button
  - "Remember me" checkbox (left) + "Forgot password?" link (right)
  - DEMO SHORTCUT: Show 4 colored role-pill buttons below the divider:
    [Admin] [Procurement Officer] [Manager] [Vendor]
    Clicking one auto-fills credentials and submits login instantly
  - Sign In button: full-width, indigo gradient, subtle glow on hover
  - "Don't have an account? Sign up" link below button
  - On success → redirect to /dashboard

REGISTER PAGE:
- Same split layout as login
- Right panel has a multi-step form with animated step progress bar at top
- Step 1 — Account: Full Name, Work Email, Password, Confirm Password
- Step 2 — Organization: Company Name, Industry (select), GST Number (optional)
- Step 3 — Role: 4 large card-style role selectors with icon, title, description for each role
- Step 4 — Done: Animated success checkmark, "Go to Dashboard" button
- "Back" and "Next" navigation between steps
- Progress bar fills indigo as steps complete

FORGOT PASSWORD PAGE:
- Minimal centered card
- Email input
- "Send Reset Link" button
- After click: morphs to success state with animated checkmark and "Check your inbox" message
- Link back to login

GUARD: 
- All app routes check for authenticated user in Zustand
- Unauthenticated → redirect to /login
- After login, set user role in store, redirect to /dashboard
```

---

## SECTION 2 — LAYOUT SHELL (SIDEBAR + HEADER)

```
Build the persistent app shell: sidebar navigation + top header. This wraps all authenticated pages.

SIDEBAR:
- Fixed left, width 240px, collapsible to 64px (icon-only mode)
- Background: #0D1117
- Top: VendorBridge logo + wordmark (indigo icon + white text), collapses to icon-only
- Collapse toggle button: arrow chevron at bottom of sidebar
- Navigation items (with lucide icons):
  Home/Dashboard (LayoutDashboard icon)
  Vendors (Building2 icon)
  RFQs (FileText icon)
  Quotations (MessageSquare icon)
  Approvals (CheckSquare icon) — show amber badge with pending count
  Purchase Orders (ShoppingCart icon)
  Invoices (Receipt icon)
  Activity Logs (Activity icon)
  Reports (BarChart3 icon)
  Settings (Settings icon) — at bottom of sidebar
- Active item: indigo left border + indigo text + subtle indigo bg
- Hover: lighten bg slightly, text turns white
- Show/hide nav items based on user role:
  vendor → only sees: Dashboard, My RFQs, My Quotations, My Purchase Orders
  manager → sees: Dashboard, RFQs, Quotations, Approvals, Reports
  procurement_officer → sees all except Settings
  admin → sees everything
- Bottom of sidebar: User avatar + name + role badge + logout button

HEADER:
- Fixed top, height 64px, background rgba(10,15,30,0.85), backdrop-blur-lg
- Left: Page title (changes dynamically per current route)
- Right cluster:
  - Global search bar (Cmd+K shortcut): opens a command palette modal
  - Notification bell with red badge count (pull from unread notifications in store)
  - User avatar circle → dropdown menu with: My Profile, Settings, Switch Role (for demo), Sign Out
  - Current role badge displayed next to avatar

COMMAND PALETTE (Cmd+K):
- Full-screen overlay with blurred backdrop
- Search input at top
- Results: navigate to Vendors, RFQs, create new items, jump to recent POs
- Keyboard navigable (arrow keys + enter)
```

---

## SECTION 3 — DASHBOARD

```
Build the /dashboard page.

TOP ROW — KPI CARDS (4 cards, responsive grid):
Each card uses glassmorphism: bg rgba(255,255,255,0.04), border rgba(255,255,255,0.08), blur
- Card 1: Total Spend This Month — ₹ amount, trend arrow + % vs last month, indigo sparkline mini-chart
- Card 2: Active RFQs — count, "X closing this week" subtitle, blue accent
- Card 3: Pending Approvals — count, highlight in amber if > 0, "Needs your attention" if manager role
- Card 4: Cost Savings — ₹ saved (difference between highest and selected quotes), green accent

SECOND ROW — BUDGET TRACKER + PROCUREMENT FUNNEL:
- Budget Tracker Card (left, 60%):
  - "Monthly Budget" label + ₹ budget amount
  - Large horizontal progress bar (indigo fill, shows % used)
  - Below bar: Spent ₹X of ₹Y budget. Remaining: ₹Z
  - 3 sub-bars below: IT Spend / Operations / Office Supplies (category breakdown)
- Procurement Funnel (right, 40%):
  - Funnel visualization using Recharts:
    RFQs Created → Quotations Received → Approved → PO Issued
  - Each stage shows count and drop-off %

THIRD ROW — CHARTS:
- Monthly Spend Trend (left, 65%): Line chart, 6 months, two lines: Budget vs Actual
  - Smooth curves, area fill with opacity gradient below each line
  - Recharts ResponsiveContainer, CartesianGrid subtle, custom tooltip
- Spend by Category (right, 35%): Donut chart with legend below

FOURTH ROW — RECENT ACTIVITY + QUICK ACTIONS:
- Recent Activity Feed (left, 65%):
  - Tabs: Recent POs | Recent RFQs | Pending Approvals
  - Compact table in each tab (5 rows, status badges, amounts)
  - "View All →" link
- Quick Action Cards (right, 35%):
  - 4 action cards in a 2x2 grid:
    [+ New RFQ] [+ Add Vendor] [View Approvals] [Generate Report]
  - Each card: icon, label, short description, hover glow effect
  - Only show actions the current role can perform

VENDOR SCORECARD SNAPSHOT (bottom row, full width):
- Table of top 5 vendors by spend this month
- Columns: Vendor, Category, Spend, On-Time %, Quote Accuracy, Rating, Trend (up/down arrow)
- "View Full Scorecard →" link to reports page

WELCOME BANNER (shown once per session at top, dismissable):
- "Good morning/afternoon, [Name] 👋" 
- Current date + role badge
- If role is manager and there are pending approvals: "You have X approvals waiting. Review now →"
```

---

## SECTION 4 — VENDOR MANAGEMENT

```
Build the Vendor Management module: /vendors, /vendors/new, /vendors/:id, /vendors/:id/edit

VENDOR LIST PAGE (/vendors):
Top bar:
- Page title "Vendors" + subtitle "Manage your supplier network"
- Search input with search icon (searches name, GST, category)
- Filter pills: All | Active | Inactive | Pending Verification
- Category filter dropdown
- View toggle: Table view / Card view (grid)
- "Add Vendor" button (indigo, primary)

TABLE VIEW columns:
| Vendor | Category | GST Number | Contact | Email | Status | Rating | Spend (Month) | Actions |
- Vendor column: Avatar circle (initials, colored) + bold name + company type small text
- Category: colored tag badges
- Status: pill badge (Active=emerald, Inactive=gray, Pending=amber)
- Rating: star icons (filled/empty) + numeric (4.2)
- Spend (Month): ₹ amount with mini trend bar
- Actions: three-dot dropdown → View / Edit / Deactivate / View POs

CARD VIEW (grid, 3 cols desktop, 2 tablet, 1 mobile):
Each card (glassmorphism):
- Top: vendor avatar + name + status badge
- Middle: category tags, GST snippet, contact person
- Bottom: rating stars + spend amount + "View Details" button

ADD/EDIT VENDOR (/vendors/new):
Split layout: left = form, right = live preview card (updates as user types)
Tabs inside form:
  Tab 1 — Basic Info:
    Vendor Name*, Vendor Code (auto: VND-0001), Category (multi-select chips), Status, Description
  Tab 2 — Contact:
    Contact Person*, Email*, Phone*, Alt Phone, Website, Full address (Line1, Line2, City, State dropdown, PIN)
  Tab 3 — GST & Finance:
    GST Number (with format validation tooltip), PAN, Tax Category, Bank Name, Account Number, IFSC
  Tab 4 — Documents & Notes:
    Upload area (drag-drop): GST Certificate, PAN, Trade License
    Rating slider (1-5 stars clickable)
    Internal notes textarea
    Tags input (custom labels for vendor)
Form footer: Save Vendor (primary) | Save as Draft | Cancel

VENDOR DETAIL PAGE (/vendors/:id):
Hero section:
- Large vendor avatar + gradient banner behind it
- Vendor name (H1), category tags, status badge, overall rating
- Action buttons: Edit / Send Email / Deactivate / Share
- 4 stat chips: Total POs | Total Spend | Avg Delivery Time | Quote Win Rate

Tabs:
  Overview: Info cards grid (contact, GST, bank, address in clean card layout)
  Performance: Vendor scorecard — radar chart (Price/Quality/Delivery/Response/Rating), 
               trend line of monthly spend, on-time delivery bar chart
  RFQs: Table of all RFQs vendor was invited to, with status
  Quotations: Table of submitted quotes with amounts and status
  Purchase Orders: POs issued to this vendor
  Documents: uploaded docs list with preview and download
  Activity: timeline of all activity for this vendor
```

---

## SECTION 5 — RFQ MODULE

```
Build the RFQ module: /rfq, /rfq/create, /rfq/:id

RFQ LIST PAGE (/rfq):
Top bar:
- "RFQs" title + "Request for Quotations" subtitle
- Search input
- Status filter tabs: All | Draft | Open | Closed | Awarded
- Priority filter: All | Low | Medium | High | Urgent
- Date range picker
- "Create RFQ" button (indigo)

RFQ TABLE columns:
| RFQ # | Title | Category | Deadline | Vendors | Quotes | Priority | Status | Created By | Actions |
- RFQ #: monospace blue link text
- Deadline: date + colored countdown chip (green if >7 days, amber if 3-7, red if <3 days)
- Vendors: avatar stack (up to 3 vendor avatars overlapping) + "+X more"
- Quotes: count with progress bar (quotes received / vendors invited)
- Priority: colored badge
- Status: pill badge
- Actions: View / Edit / Close / Duplicate / Delete

CREATE RFQ (/rfq/create) — 3-step wizard with animated progress bar:

STEP 1 — RFQ Details:
  RFQ Title* (large prominent input)
  RFQ Number (auto: RFQ-2024-0001, editable)
  Category* (select: Products / Services / Both)
  Sub-Category (select based on category)
  Description* (rich textarea)
  Priority* (Low/Medium/High/Urgent — visual button group, not dropdown)
  Submission Deadline* (date+time picker)
  Delivery Required By (date picker)
  Budget Estimate (₹ optional — used for comparison)
  Special Instructions (textarea)

STEP 2 — Line Items:
  Dynamic table with "Add Item" button
  Each row: # | Item Name* | Description | Qty* | Unit* | Est. Unit Price | HSN Code | Delete
  Unit options: Pcs, Kg, Litre, Box, Set, MT, L, m², Hours, Other
  Add Item button adds animated new row
  Delete row: trash icon, row fades out
  Summary row at bottom: Total Items | Total Estimated Value ₹

STEP 3 — Vendors & Attachments:
  LEFT: Vendor Selector
    Search vendors input
    List of all vendors with checkboxes
    Filter by category
    Selected vendors shown as removable chip cards
    "Select All in Category" quick button
  RIGHT: Attachments + Terms
    Drag & drop upload zone (dashed border, cloud icon)
    Uploaded files list (name, size, delete)
    Terms & Conditions textarea
    
  Bottom CTA:
    "Publish RFQ" (primary, sends to all selected vendors, status → Open)
    "Save as Draft" (secondary)
    Back button

RFQ DETAIL PAGE (/rfq/:id):
Hero: RFQ number, title, priority badge, status badge, deadline countdown timer (live)
Action bar: Edit | Close RFQ | Duplicate | Share Link | Export PDF

Info grid (4 columns):
  Created By | Created Date | Deadline | Budget Estimate
  Category | Priority | Vendors Invited | Quotes Received

Tabs:
  Overview: Line items table + description + terms + attachments
  Vendors: Table — Vendor name | Status (Invited/Submitted/Declined) | Submitted At | Action (Send Reminder)
  Quotations: Mini comparison preview table, "Full Comparison →" button
  Activity: Timeline of all events for this RFQ
```

---

## SECTION 6 — QUOTATION SUBMISSION (VENDOR VIEW)

```
Build the quotation submission module: /quotations/submit/:rfqId (vendor), /quotations, /quotations/:id

VENDOR QUOTATION SUBMISSION (/quotations/submit/:rfqId):
This is the vendor's main workspace. Split layout:

LEFT PANEL (40% width, sticky while scrolling, card):
  "RFQ Details" header
  RFQ title, number, issued by (company name), deadline countdown
  Item list (read-only): for each item → name, qty, unit, description
  Attachments from buyer: downloadable list
  Important notes section

RIGHT PANEL (60% width, form):
  Header: "Submit Your Quotation" + auto-generated quote ref

  SECTION A — Pricing Table:
  For each RFQ line item, a row with:
    Item Name (read-only) | Qty (read-only) | Unit Price* (₹ input) | GST %* (select: 0/5/12/18/28) | Total (auto-calculated)
  Grand Total card below table:
    Subtotal: ₹X
    GST Amount: ₹Y
    GRAND TOTAL: ₹Z (large, indigo)

  SECTION B — Delivery & Terms:
    Delivery Timeline (select: Within 7 days / 15 / 30 / 60 / Custom)
    Custom date picker (shows if Custom selected)
    Delivery Terms (select: Ex-works / FOB / CIF / Door Delivery)
    Payment Terms (select: Advance / Net 15 / Net 30 / Net 45 / Net 60)
    Warranty (text input: e.g., "1 Year on-site warranty")

  SECTION C — Notes & Attachments:
    Notes textarea (exclusions, special conditions, etc.)
    Attachment upload (product specs, brochures, certificates)
    
  ACTION BAR (sticky bottom):
    "Save as Draft" (outline) | "Preview Quote" (outline) | "Submit Quotation" (primary indigo)
    
  After Submit: Full-page success screen
    Animated checkmark
    Quote reference number: QT-2024-0001
    Submitted at: timestamp
    "View My Quotation" button | "Back to My RFQs" button

QUOTATION LIST — PROCUREMENT VIEW (/quotations):
Top bar: "Quotations" title, search, filter by RFQ / Vendor / Status, "Bulk Compare" button

Table columns:
| Quote Ref | RFQ | Vendor | Submitted | Grand Total | Delivery | Status | Actions |
- Status: Submitted / Under Review / Awarded / Rejected
- Actions: View | Compare | Award | Reject

QUOTATION DETAIL (/quotations/:id):
Two-column layout:
Left: Full quote document view (styled like a professional quotation document)
Right: Actions panel — status history, approve/reject/award buttons, remarks input, comparison link
```

---

## SECTION 7 — QUOTATION COMPARISON

```
Build the quotation comparison page: /rfq/:id/compare

This is one of the most important pages. Make it visually impressive.

HEADER SECTION:
- Page: "Compare Quotations"
- RFQ title, number, deadline badge
- Filter bar: Sort by (Price / Delivery / Rating / Submission Date)
- "Highlight Best Value" toggle (ON by default)
- "Award to Vendor" button (disabled until a vendor is selected)

COMPARISON TABLE (horizontally scrollable):
Structure:
  FIXED LEFT COLUMN (criteria list, width 220px):
    VENDOR INFO
    ─ Vendor Name
    ─ Rating
    ─ Submitted
    PRICING
    ─ [Each line item name] (one row per item)
    ─ Subtotal
    ─ GST
    ─ GRAND TOTAL
    TERMS
    ─ Delivery Timeline
    ─ Payment Terms
    ─ Warranty
    NOTES

  ONE COLUMN PER VENDOR (min-width 200px each):
    VENDOR HEADER:
      Vendor avatar + name
      Radio button to select this vendor
      "Best Value" / "Best Price" / "Fastest" badge if applicable
    
    RATING: Star display
    SUBMITTED: Date
    
    Per item: Unit price + GST% + row total
      → Lowest unit price in each row: green background, "Lowest" chip
      → Highest: subtle red tint
    
    Subtotal: ₹
    GST: ₹
    GRAND TOTAL: ₹ (bold, large)
      → Overall lowest: green card bg + "💰 Best Price" badge
    
    Delivery: text
      → Fastest: "⚡ Fastest" chip
    Payment Terms: text
    Warranty: text
    Notes: text (2-line truncate + expand)

SCORING CARD (below table):
  Weighted Score card for each vendor (auto-calculated):
    Price Score: 50%
    Delivery Score: 30%
    Rating Score: 20%
    TOTAL SCORE: X/100 with circular progress indicator
  Recommended vendor highlighted with gold border

AWARD MODAL (opens when "Award to Vendor" clicked):
  Shows selected vendor card (name, rating, grand total)
  Remarks textarea: "Add your selection reason..."
  "Send for Approval" button → creates approval record → toast "Sent to approvals ✓"
  Or if admin: "Award Directly" button

SAVINGS SUMMARY BANNER (below table):
  Indigo banner: "By selecting [Vendor], you save ₹X vs highest quote (X%)"
```

---

## SECTION 8 — APPROVAL WORKFLOW

```
Build the approval module: /approvals, /approvals/:id

APPROVAL QUEUE (/approvals):
For managers/admins. The first thing they see after login.

Top bar:
- "Approvals" title + pending count badge
- Filter tabs: All | Pending | Approved | Rejected | Info Requested
- Filter by Type: Quotation Award / PO Release / Invoice
- Filter by Priority / Date range

APPROVAL CARDS LIST (card layout, not table, for better UX):
Each card (glassmorphism, indigo left border for pending):
  TOP: Request ID + Type badge + Priority badge (right-aligned)
  MIDDLE: 
    "Vendor X's quote for [RFQ Title]" — clickable link
    Amount: ₹X (large)
    Requested by: [avatar + name] · [time ago]
  BOTTOM: 
    Status badge + "Review →" button (indigo)
    Deadline chip if urgent

Pending count summary banner at top: "X requests need your attention"

APPROVAL DETAIL (/approvals/:id):
3-column layout:

LEFT COLUMN — Summary (25%):
  Request card:
    ID, Type, Priority badge, Status badge
    Created by + date
    Amount: ₹X (large indigo number)
  Workflow Progress:
    Vertical stepper:
      ✓ Created (green)
      ✓ Submitted for Approval (green)
      → Pending Manager Approval (current, animated pulse)
      ○ Admin Review (if amount > ₹1,00,000)
      ○ Complete
  Related Documents:
    Link to RFQ / Quotation / PO (whichever is relevant)

CENTER COLUMN — Document Preview (45%):
  Shows the relevant document inline:
  For quotation award: side-by-side mini table (selected vendor vs runner-up)
  All line items with pricing
  Grand total highlighted
  Vendor contact card
  Attached docs as download links

RIGHT COLUMN — Approval Action (30%):
  Approver info: "Reviewing as [Name], [Role]"
  
  APPROVAL HISTORY timeline:
    Each step: avatar + name + action + timestamp + remarks
    (Scrollable if multi-step)
  
  ACTION PANEL:
    Remarks textarea: "Add your remarks (required for rejection)"
    Character counter
    3 large action buttons:
      ✅ APPROVE (emerald green, full width)
      ❌ REJECT (red, full width)
      ❓ Request More Info (outline, full width)
    Clicking Approve/Reject → confirmation dialog → action logged → status updated → toast notification

MULTI-LEVEL APPROVAL:
  If amount > ₹1,00,000: requires both Manager + Admin
  Stepper shows both steps
  After manager approves → status "Pending Admin Approval" → admin notified
```

---

## SECTION 9 — PURCHASE ORDERS & INVOICES

```
Build the PO and Invoice module: /orders, /orders/:id, /invoices, /invoices/:id, /invoices/:id/generate

PURCHASE ORDER LIST (/orders):
Top bar: "Purchase Orders" + search + status filters + "Create PO" button

Table columns:
| PO # | Vendor | RFQ | Issue Date | Delivery Date | Amount | Status | Actions |
- Status: Draft | Issued | Acknowledged | Delivered | Cancelled
- Actions dropdown: View | Edit | Download PDF | Send Email | Generate Invoice | Cancel

CREATE PO (modal or page):
Auto-populated from approved quotation. User reviews and confirms.
Fields that can be edited: Delivery Date, Terms, Additional Notes
PO Number: auto-generated PO-2024-0001

PO DETAIL PAGE (/orders/:id):
TOP ACTION BAR (sticky):
  [Download PDF] [Print] [Send via Email] [Generate Invoice] [Mark Delivered]
  Status badge + last updated timestamp

PO DOCUMENT VIEW (styled like a real legal document):
  White card with subtle shadow on dark background
  Header:
    Left: Company logo placeholder + company name + address + GST
    Right: "PURCHASE ORDER" title (large, indigo) + PO# + Issue Date + Delivery Date
  Divider line
  Vendor block (left) + Bill To block (right): name, address, GST
  Line items table:
    # | Description | HSN | Qty | Unit | Unit Price | GST% | Amount
    Footer row: Subtotal | GST | Grand Total (highlighted)
  Terms & Conditions section
  Signature block: "Authorized by [Name]" + date
  Footer: "Generated by VendorBridge · PO-2024-0001"

INVOICE GENERATION (/invoices/:id/generate or modal from PO detail):
Auto-filled from PO. Additional fields:
  Invoice Date (today default)
  Due Date (auto from payment terms)
  Discount (% or ₹ flat, optional)
  Additional Charges (shipping/handling, optional)
  Payment Reference (optional)
  Bank details for payment section

INVOICE DETAIL (/invoices/:id):
Same document-style view as PO but with "INVOICE" heading.
Extra section: "Payment Details" with bank account info.

INVOICE ACTIONS:
  [Download PDF]: jsPDF generates a proper A4 PDF, triggers browser download
  [Print]: window.print() — print CSS hides all nav/buttons, shows only invoice
  [Send via Email]: Modal opens:
    To: vendor email (pre-filled, editable)
    CC: optional
    Subject: "Invoice INV-2024-0001 from [Company Name]"
    Message: editable body with professional default text
    "PDF attached automatically" note
    [Send Email] button → 1.5s loading → success toast → logs activity
  [Mark as Paid]: Updates status, prompts for payment reference number
  [Duplicate]: Creates new invoice draft

INVOICE LIST (/invoices):
Table: Invoice # | PO # | Vendor | Invoice Date | Due Date | Amount | Status | Actions
Status: Draft | Sent | Paid | Overdue (auto-computed from due date)
Overdue invoices highlighted in red row tint
```

---

## SECTION 10 — ACTIVITY LOGS & NOTIFICATIONS

```
Build the Activity Logs page: /logs

PAGE LAYOUT — Two-panel layout:

LEFT PANEL (65%) — Activity Timeline:
  FILTER BAR:
    Search input
    Module filter chips: All | RFQ | Vendor | PO | Invoice | Approval | User
    User filter dropdown
    Date range picker
    Export CSV button (top right)

  TIMELINE FEED:
  Each entry is a timeline row:
    Left: colored dot icon (green=created, blue=updated, amber=submitted, emerald=approved, red=rejected)
    Center:
      [User Avatar small] [User Name] [action verb] [entity name (link)] 
      Short description below
      [Module badge] [time ago]
    Right: full timestamp (visible on hover)
  
  Activity types with colors:
    created → indigo dot + FilePlus icon
    updated → blue dot + Pencil icon
    submitted → amber dot + Send icon
    approved → emerald dot + CheckCircle icon
    rejected → red dot + XCircle icon
    generated → purple dot + Download icon
    sent_email → cyan dot + Mail icon
    deleted → red dot + Trash icon
    logged_in → gray dot + LogIn icon
  
  Load More button at bottom (or infinite scroll)

RIGHT PANEL (35%) — Notifications:
  Header: "Notifications" + "Mark all read" button
  Tabs: All | Unread | System
  
  Notification card:
    Icon (colored by type) + Title (bold) + Description + Time ago
    Blue left border if unread
    Click → navigate to related entity + mark as read
  
  Notification types:
    🔵 New quotation received for RFQ X
    🟡 Approval required: RFQ X quotation award
    ✅ Your quote was approved
    ❌ Approval rejected for PO X
    📄 Invoice INV-X has been generated
    ⚠️ RFQ deadline approaching (24h warning)
    💰 Invoice overdue: INV-X

AUDIT LOG SECTION (collapsible, below timeline):
  Toggle button: "Show Audit Log ↓"
  Formal compliance audit table:
    Timestamp | User | Role | Action | Module | Entity ID | IP Address
  Export to CSV button
  Monospace font for technical fields
```

---

## SECTION 11 — REPORTS & ANALYTICS

```
Build the Reports & Analytics page: /reports

This is a showcase page. Make it visually impressive with multiple chart types.

TOP: "Reports & Analytics" title + date range picker (Last 7 days / 30 days / 90 days / Custom) + "Export Report" button

TABS: Overview | Vendor Performance | Procurement Stats | Spend Analysis

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TAB 1 — OVERVIEW
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
4 large KPI metric cards (glassmorphism, icon + big number + trend):
  Total Spend YTD | Active Vendors | RFQs Completed | Estimated Savings

CHART ROW 1:
  Monthly Procurement Spend (left 65%):
    Area chart with gradient fill (indigo to transparent)
    Two series: Budget vs Actual
    Tooltip with both values
    6-month view
  
  Top Categories by Spend (right 35%):
    Horizontal bar chart (5 categories)
    Each bar: category name left, ₹ amount right, colored fill

CHART ROW 2 (3 equal columns):
  Quotation Funnel: Funnel chart (RFQs → Quotes → Awarded → PO Issued)
  Invoice Status Breakdown: Donut chart (Paid/Sent/Draft/Overdue)
  Approval Rate: Gauge chart or large stat card with Approved/Rejected/Pending counts

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TAB 2 — VENDOR PERFORMANCE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
VENDOR SCORECARD TABLE (full width):
  Sortable table with:
    Vendor | Total POs | Total Spend | On-Time % | Quote Win Rate | Avg Price Score | Rating | Trend
  Color-code On-Time %: green ≥90%, amber 70-89%, red <70%
  Mini sparkline in Trend column
  Row click → vendor detail

VENDOR COMPARISON (below table):
  "Select up to 3 vendors to compare" with multi-select
  Radar/Spider chart comparing: Price, Quality, Delivery, Responsiveness, Compliance
  Recharts RadarChart component

PERFORMANCE BADGES (right panel):
  🏆 Most Reliable Vendor: [Name]
  💰 Best Price Vendor: [Name]
  ⚡ Fastest Delivery: [Name]

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TAB 3 — PROCUREMENT STATS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
METRICS CARDS ROW:
  Avg RFQ Cycle Time (days) | Avg Quotes per RFQ | Approval Rate % | Avg PO Value ₹

CHARTS:
  RFQ Status Distribution: Donut chart
  Avg Time Per Stage: Horizontal bar (RFQ Creation → Quote Receipt → Approval → PO Issue)
  Month-over-Month POs: Bar chart

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TAB 4 — SPEND ANALYSIS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SPEND HEATMAP (full width):
  Calendar-style heatmap (like GitHub contribution graph)
  Each day: colored by spend intensity (light indigo → dark indigo)
  Hover tooltip: date + ₹ amount
  12-month view

TOP EXPENSE TABLE:
  Rank | Category | Spend ₹ | % of Total | vs Last Period | Trend
  Progress bar in Spend column

EXPORT CONTROLS (sticky bottom bar on all tabs):
  "Export as PDF" | "Export as CSV" | "Export as Excel"
  Each triggers a download of the current tab's data
```

---

## SECTION 12 — SETTINGS & PROFILE

```
Build a settings page: /settings

TABS:
  Profile | Organization | Notifications | Users (admin only) | Security

PROFILE TAB:
  Avatar upload (click to change, circular cropper)
  Name, Email (read-only), Phone, Job Title, Department
  "Update Profile" button

ORGANIZATION TAB (admin only):
  Company Name, Industry, GST Number, PAN
  Company Address
  Logo upload
  Default Currency (₹ INR, pre-selected)
  Fiscal Year Start Month
  Default Payment Terms
  "Save Organization" button

NOTIFICATIONS TAB:
  Toggle switches for each notification type:
    New quotation received
    Approval required
    Invoice overdue
    RFQ deadline (24h warning)
    PO acknowledged by vendor
  Email notification toggle
  In-app notification toggle

USERS TAB (admin only):
  User table: Name | Email | Role | Status | Last Login | Actions (Edit/Deactivate)
  "Invite User" button → modal with email + role selector
  Role change: dropdown selector per row

SECURITY TAB:
  Change Password form
  Active sessions list (mock): device, location, last seen, revoke button
```

---

## SECTION 13 — GLOBAL POLISH & MICRO-INTERACTIONS

```
Apply these finishing touches across the entire app:

ANIMATIONS & TRANSITIONS:
  - Page transitions: fade in (opacity 0 → 1, translateY 8px → 0, duration 300ms)
  - Card hover: subtle scale(1.01) + shadow lift
  - Button click: scale(0.97) briefly
  - Sidebar collapse: smooth width transition 200ms
  - Status badge changes: color transition 300ms
  - Number counters on dashboard KPI cards: count up animation on mount
  - Chart loading: bars/lines animate in from 0 on mount
  - Toast notifications: slide in from top-right, auto-dismiss after 4s

EMPTY STATES (every list page):
  Centered illustration (use a simple SVG icon, not external image)
  Bold "No [items] yet" heading
  Gray helper text
  Contextual CTA button
  Examples:
    Vendors: "No vendors added yet" + [+ Add Vendor]
    RFQs: "No RFQs created yet" + [Create First RFQ]
    Approvals (manager): "All caught up! No pending approvals" + checkmark icon

SKELETON LOADERS:
  All tables show skeleton rows (animated shimmer) while loading
  Cards show skeleton blocks
  Use CSS animation: background linear-gradient shimmer effect

ERROR STATES:
  Form errors: red border + red text below field
  Global error: toast with error icon
  404 page: full-page with illustration + "This page doesn't exist" + [Back to Dashboard]
  403 page: "You don't have permission to view this"

PRINT STYLES:
  @media print CSS that hides: sidebar, header, action buttons, filters
  Shows only document content (PO/Invoice)
  Adds company logo and "Confidential" footer

RESPONSIVE BREAKPOINTS:
  Mobile (<768px):
    Sidebar becomes slide-out drawer with hamburger menu
    Tables become card-based list view
    Charts stack vertically
    KPI cards: 2x2 grid
  Tablet (768-1024px):
    Sidebar collapses to icon-only automatically
    2-column card grids
  Desktop (>1024px):
    Full sidebar expanded
    All multi-column layouts

ACCESSIBILITY:
  All interactive elements: focus ring (indigo outline)
  ARIA labels on icon-only buttons
  Screen reader text for status badges
  Keyboard navigation for tables and modals

DARK/LIGHT MODE TOGGLE:
  Toggle in header (moon/sun icon)
  Light mode: bg #F8FAFC, cards white, text #0F172A
  Dark mode: bg #0A0F1E (default)
  Persist preference in localStorage
```

---

## SECTION 14 — ADDITIONAL PREMIUM FEATURES (Bonus / Hackathon Differentiators)

```
These features make VendorBridge stand out from basic implementations:

FEATURE 1 — SMART INTAKE FORM (New Procurement Request):
Route: /requests/new
A simplified form for non-procurement users to raise a procurement need:
  What do you need? (text)
  Estimated quantity + unit
  Needed by date
  Budget (optional)
  Upload reference files
On submit: creates a draft RFQ automatically, notifies procurement officer
This mimics modern "Intake Management" features in Coupa/Zip HQ

FEATURE 2 — VENDOR HEALTH SCORECARD (on vendor detail and dashboard):
Auto-calculated score (0-100) from:
  On-Time Delivery Rate (30%)
  Quote Response Rate (20%)
  Price Competitiveness (25%)
  Quality Score (user-rated) (25%)
Show as circular progress gauge with color (green/amber/red)

FEATURE 3 — BUDGET TRACKER MODULE:
/budgets page:
  Budget categories: IT / Operations / Office / Marketing / Other
  Set monthly/annual budget per category
  Track spend vs budget in real time
  Alert when budget is 80% consumed (amber) or exceeded (red)
  Bar chart: budget vs actual per category

FEATURE 4 — COST SAVINGS TRACKER:
Dashboard card + Reports tab:
  For each awarded quotation: calculate savings = (highest_quote - selected_quote)
  Show cumulative savings this month / this quarter / this year
  "VendorBridge has helped you save ₹2,45,000 this quarter" — green banner

FEATURE 5 — QUICK ACTIONS COMMAND BAR (already in Cmd+K):
Enhance with:
  "Create RFQ" → opens create flow
  "Add vendor [name]" → pre-fills vendor form
  "Find PO [number]" → jumps to PO detail
  "View pending approvals" → navigates to approvals

FEATURE 6 — BULK OPERATIONS:
  On vendor list: select multiple → bulk deactivate / export
  On quotation list: select multiple → bulk compare / bulk reject
  On invoice list: select multiple → bulk download PDFs / bulk send email

FEATURE 7 — STATUS TIMELINE ON EVERY ENTITY:
  Every RFQ, PO, Invoice, Approval has a compact status timeline at the top
  Shows each status change with timestamp and who did it
  Visual step indicator with current status highlighted

FEATURE 8 — REAL-TIME NOTIFICATION SIMULATION:
  Use setInterval every 30 seconds to simulate a new notification arriving
  Show a toast: "New quotation received for [RFQ name]"
  Update bell badge count
  Add to notification list
  This creates a "live" feeling during demo

FEATURE 9 — ONBOARDING TOOLTIPS (for first-time user):
  On first login, show a guided tour:
    Step 1: "This is your dashboard" (highlight KPI cards)
    Step 2: "Create your first RFQ here" (highlight RFQ nav item)
    Step 3: "Track approvals here" (highlight approvals)
  Use a simple tooltip/popover sequence
  "Skip tour" option
  Store completion in localStorage
```

---

## SECTION 15 — DEMO ACCOUNTS & SEED DATA SPEC

```
Pre-populate localStorage with this data on first load (check a "seeded" flag first):

DEMO CREDENTIALS (show these on login page as quick-login buttons):
  Admin:                admin@vendorbridge.com / admin123
  Procurement Officer:  officer@vendorbridge.com / officer123
  Manager/Approver:     manager@vendorbridge.com / manager123
  Vendor:               vendor@techsupply.com / vendor123

VENDORS (8 total):
  TechSupply Pvt Ltd — IT, Electronics — Active — Rating 4.5 — Mumbai
  OfficeEssentials Co — Office Supplies — Active — Rating 3.8 — Delhi
  SwiftLogistics Ltd — Logistics — Active — Rating 4.2 — Bangalore
  BuildMart India — Construction — Active — Rating 4.0 — Pune
  GreenPack Solutions — Packaging — Pending — Rating 3.5 — Chennai
  Skytech Systems — IT — Active — Rating 4.7 — Hyderabad
  PrintWorld India — Printing — Inactive — Rating 3.2 — Mumbai
  DataSecure Pvt Ltd — IT Security — Active — Rating 4.9 — Bangalore

RFQs (6 total, mix of statuses):
  RFQ-2024-0001: "Laptop Procurement Q1" — Open — High priority — 3 vendors invited — 2 quotes received
  RFQ-2024-0002: "Office Chair Bulk Purchase" — Awarded — Medium — 4 vendors — 4 quotes
  RFQ-2024-0003: "Server Infrastructure Upgrade" — Closed — Urgent — 2 vendors — 2 quotes
  RFQ-2024-0004: "Annual Stationery Supply" — Draft — Low — 0 vendors
  RFQ-2024-0005: "Security Audit Services" — Open — High — 3 vendors — 1 quote received
  RFQ-2024-0006: "Packaging Material Q2" — Open — Medium — 2 vendors — 0 quotes

APPROVALS (4):
  APR-0001: Pending — Quotation Award for RFQ-0001 — ₹4,85,000 — High
  APR-0002: Approved — PO Release for RFQ-0002 — ₹1,20,000 — Medium
  APR-0003: Rejected — Quotation Award for RFQ-0003 — ₹12,50,000 — Urgent
  APR-0004: Pending — Invoice approval — ₹65,000 — Low

PURCHASE ORDERS (5):
  PO-2024-0001: Issued — TechSupply — ₹4,85,000 — Delivery: 30 Jan
  PO-2024-0002: Delivered — OfficeEssentials — ₹1,20,000 — Delivered 15 Jan
  PO-2024-0003: Acknowledged — Skytech — ₹2,30,000 — Delivery: 28 Feb
  PO-2024-0004: Draft — SwiftLogistics — ₹85,000
  PO-2024-0005: Cancelled — PrintWorld — ₹45,000

INVOICES (4):
  INV-2024-0001: Paid — PO-0002 — ₹1,20,000 — OfficeEssentials
  INV-2024-0002: Sent — PO-0001 — ₹4,85,000 — TechSupply — Due in 15 days
  INV-2024-0003: Overdue — PO-0003 — ₹2,30,000 — Skytech — 5 days overdue
  INV-2024-0004: Draft — PO-0004 — ₹85,000 — SwiftLogistics

MONTHLY SPEND DATA (for charts, last 6 months):
  Jan: Budget ₹8,00,000 | Actual ₹7,20,000
  Feb: Budget ₹8,00,000 | Actual ₹8,50,000
  Mar: Budget ₹9,00,000 | Actual ₹6,80,000
  Apr: Budget ₹9,00,000 | Actual ₹9,10,000
  May: Budget ₹10,00,000 | Actual ₹8,90,000
  Jun: Budget ₹10,00,000 | Actual ₹4,20,000 (month in progress)

BUDGET CATEGORIES:
  IT: Budget ₹4,00,000 | Spent ₹3,20,000
  Operations: Budget ₹2,50,000 | Spent ₹2,80,000 (OVER BUDGET — show red)
  Office: Budget ₹1,50,000 | Spent ₹85,000
  Marketing: Budget ₹1,00,000 | Spent ₹35,000
  Other: Budget ₹1,00,000 | Spent ₹0
```

---

## SECTION 16 — COMMON ERRORS & FIXES FOR VIBE CODING

```
If you encounter these errors, use the corresponding fix prompt:

ERROR: "Cannot find module 'recharts'"
FIX: npm install recharts

ERROR: "Cannot find module 'zustand'"
FIX: npm install zustand

ERROR: "'useNavigate' is not exported from 'react-router-dom'"
FIX: Make sure you're using react-router-dom v6. Wrap app in <BrowserRouter>

ERROR: Charts not rendering / showing blank
FIX: Wrap all Recharts charts in a div with explicit height: 
  <div style={{width: '100%', height: 300}}><ResponsiveContainer>...</ResponsiveContainer></div>

ERROR: TailwindCSS classes not applying
FIX: Make sure tailwind.config.js content array includes './src/**/*.{js,jsx,ts,tsx}'

ERROR: Backdrop blur not working
FIX: Add 'backdrop-filter: blur(...)' in CSS directly, not just Tailwind class. Some browsers need -webkit prefix.

ERROR: PDF download not working
FIX: npm install jspdf html2canvas. Use html2canvas to capture the DOM element, then jsPDF.addImage()

ERROR: localStorage data not persisting between refreshes
FIX: In Zustand store, use persist middleware: import {persist} from 'zustand/middleware'

ERROR: Routing not working / all routes go to 404
FIX: Make sure App.jsx wraps everything in <BrowserRouter> or use HashRouter for static hosting

ERROR: Modal not appearing / z-index issues
FIX: Add z-index: 9999 and position: fixed to modal overlay. Portal into document.body using ReactDOM.createPortal

ERROR: Form validation not showing errors
FIX: Make sure to use formState: {errors} from useForm() and display {errors.fieldName?.message}

GENERAL VIBE CODING TIPS:
- Build one section at a time — don't paste multiple sections at once
- After each section builds, test it, then paste the next
- If the AI adds wrong routes or breaks existing code, say "revert to last working state and try again"
- Use "make this more premium and polished" as a follow-up to any page
- Use "add smooth animations to this page" as a generic polish prompt
- To test all roles: use the quick-login buttons on the login page
```

---

## APPENDIX — COMPLETE COLOR TOKENS (copy into globals.css)

```css
:root {
  --bg-primary: #0A0F1E;
  --bg-secondary: #0D1117;
  --bg-tertiary: #111827;
  --surface: rgba(255, 255, 255, 0.04);
  --surface-hover: rgba(255, 255, 255, 0.07);
  --border: rgba(255, 255, 255, 0.08);
  --border-strong: rgba(255, 255, 255, 0.15);
  --accent: #6366F1;
  --accent-hover: #4F46E5;
  --accent-glow: rgba(99, 102, 241, 0.3);
  --success: #10B981;
  --warning: #F59E0B;
  --danger: #EF4444;
  --info: #3B82F6;
  --text-primary: #F9FAFB;
  --text-secondary: #9CA3AF;
  --text-muted: #6B7280;
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-blur: blur(12px);
  --radius-card: 12px;
  --radius-btn: 8px;
  --shadow-card: 0 4px 24px rgba(0, 0, 0, 0.4);
  --shadow-glow: 0 0 20px rgba(99, 102, 241, 0.3);
  --transition: all 200ms ease;
}

/* Glassmorphism utility */
.glass {
  background: var(--glass-bg);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid var(--border);
  border-radius: var(--radius-card);
}

/* Glow button effect */
.btn-primary:hover {
  box-shadow: var(--shadow-glow);
  transform: translateY(-1px);
}

/* Page transition */
.page-enter {
  opacity: 0;
  transform: translateY(8px);
}
.page-enter-active {
  opacity: 1;
  transform: translateY(0);
  transition: opacity 300ms ease, transform 300ms ease;
}

/* Shimmer skeleton */
@keyframes shimmer {
  0% { background-position: -200px 0; }
  100% { background-position: calc(200px + 100%) 0; }
}
.skeleton {
  background: linear-gradient(90deg, #1a2035 25%, #1e2744 50%, #1a2035 75%);
  background-size: 200px 100%;
  animation: shimmer 1.5s infinite;
  border-radius: 6px;
}
```

