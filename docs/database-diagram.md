# Database Diagram

This shows the Group Travel App's tables and how they connect. GitHub renders the
Mermaid diagram below as a picture. See [database-design.md](database-design.md)
for the full column-by-column description.

```mermaid
erDiagram
    profiles ||--o{ trips : "owns"
    profiles ||--o{ trip_members : "is"
    trips ||--o{ trip_members : "has"
    trips ||--o{ invites : "has"
    trips ||--o{ itinerary_items : "has"
    trips ||--o{ ideas : "has"
    trips ||--o{ arrivals : "has"
    trips ||--o{ expenses : "has"
    trips ||--o{ settlements : "has"
    ideas ||--o{ idea_comments : "has"
    expenses ||--o{ expense_splits : "split into"
    profiles ||--o{ expense_splits : "owes"
    itinerary_items ||--o{ item_optins : "opted into by"
    profiles ||--o{ item_optins : "opts into"
    expenses ||--o{ expense_lines : "itemized into"
    expense_lines ||--o{ line_shares : "shared via"
    profiles ||--o{ line_shares : "had"

    profiles {
        uuid id PK
        text display_name
        text home_currency
    }
    trips {
        uuid id PK
        uuid owner_id FK
        text name
        text destination
        date start_date
        date end_date
        text main_currency
        text invite_code
    }
    trip_members {
        uuid trip_id PK_FK
        uuid user_id PK_FK
        timestamptz joined_at
    }
    invites {
        uuid id PK
        uuid trip_id FK
        text email
        text token
        uuid invited_by FK
        timestamptz expires_at
    }
    itinerary_items {
        uuid id PK
        uuid trip_id FK
        text title
        date day
        time start_time
        text place
        int cost_cents
        int version
        uuid created_by FK
    }
    ideas {
        uuid id PK
        uuid trip_id FK
        text title
        boolean decided
        text link
        int cost_cents
        uuid created_by FK
    }
    idea_comments {
        uuid id PK
        uuid idea_id FK
        uuid trip_id FK
        text body
        uuid author_id FK
    }
    arrivals {
        uuid id PK
        uuid trip_id FK
        uuid user_id FK
        timestamptz arrive_at
        text location
        text flight_number
    }
    item_optins {
        uuid item_id PK_FK
        uuid user_id PK_FK
        uuid trip_id FK
        timestamptz created_at
    }
    expenses {
        uuid id PK
        uuid trip_id FK
        text description
        int amount_cents
        text currency
        uuid paid_by FK
        text split_mode
        int subtotal_cents
        int tax_cents
        int service_cents
        int tip_cents
        int entered_amount_cents
        text entered_currency
        numeric fx_rate_to_trip
        date fx_rate_date
        timestamptz deleted_at
    }
    expense_splits {
        uuid expense_id PK_FK
        uuid user_id PK_FK
        uuid trip_id FK
        int share_cents
    }
    expense_lines {
        uuid id PK
        uuid expense_id FK
        uuid trip_id FK
        text label
        int amount_cents
    }
    line_shares {
        uuid line_id PK_FK
        uuid user_id PK_FK
        uuid trip_id FK
        int weight
    }
    settlements {
        uuid id PK
        uuid trip_id FK
        uuid from_user FK
        uuid to_user FK
        int amount_cents
        timestamptz paid_at
    }
    fx_rates {
        text base PK
        text quote PK
        date as_of PK
        numeric rate
        date rate_date
    }
```

Notes:
- Every table has Row-Level Security on, scoped to trip members through `trip_id`.
- Editing or deleting an `expenses` row is further restricted to the payer
  (`paid_by = auth.uid()`) — not just any trip member; see ADR-0015.
- `profiles.id` matches the Supabase Auth user id.
- Money is always stored as whole cents plus a currency code (no floating-point money).
