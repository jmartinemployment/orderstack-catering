# AccountGo Postgres schema

This is a copy of the current AccountGo schema in `geek-accounting`, read from the Postgres Entity Framework model snapshots on 2026-12-04. Startup migrations create these tables in `public`. The catering job is not in this schema. A `CateringJob` table was considered and dropped on 2026-12-06.

The readable copy is this file, `plans/accountgo-schema.md`. The model snapshots it was read from live in the geek-accounting checkout, outside this project:

- `/Users/jeffmartin/development/geek-accounting/src/Api/Data/Migrations/Postgres/ApiDb/PostgresApiDbContextModelSnapshot.cs` — books, customers, quotations, orders, invoices, receipts, ledger, tax, bank, and documents
- `/Users/jeffmartin/development/geek-accounting/src/Api/Data/Migrations/Postgres/IdentityDb/PostgresIdentityDbContextModelSnapshot.cs` — AccountGo sign-in

Both contexts use the same Postgres connection. Integer `Id` values stay in the database. `PublicId` is what the API shows. A column is required when the model marks it required or the CLR type cannot be null. Reference columns without that mark are optional. Delete behavior `default` means the snapshot does not set `OnDelete`.

Tables: 139 (123 books, 16 identity).

## Table list

- Account
- AccountClass
- Address
- AspNetRoleClaims (identity)
- AspNetRoles (identity)
- AspNetUserClaims (identity)
- AspNetUserLogins (identity)
- AspNetUserRoles (identity)
- AspNetUsers (identity)
- AspNetUserTokens (identity)
- AssistantPseudonyms
- AuditableAttribute
- AuditableEntity
- AuditLog
- Bank
- BankReconciliation
- BankReconciliationItem
- BankStatementColumnMapping
- BankStatementDescriptionRule
- BankStatementImport
- BankStatementLine
- BankTransaction
- BooksLockChange
- CaptureAiMappingConsents
- Company
- CompanyCloseState
- CompanyInvitation
- CompanyMember
- CompanyMemberSecurityRole
- CompanySetting
- Contact
- Customer
- CustomerAllocation
- CustomerContact
- CustomerCreditNote
- CustomerCreditNoteLine
- CustomerReturnReceipt
- CustomerReturnReceiptLine
- DataProtectionKeys (identity)
- DocumentCaptureAiMappings
- DocumentCaptureAttempts
- DocumentCaptureBlobs
- DocumentCaptureLinks
- DocumentCaptures
- DocumentExportRuns
- DocumentLibraryRevisions
- DocumentNumberSeries
- DocumentUploadAdmissions
- DonationInvoiceHeader
- DonationInvoiceLine
- Donors
- EntitlementUsage
- ExternalTokenRedemptions (identity)
- FinancialYear
- GeneralLedgerHeader
- GeneralLedgerLine
- GeneralLedgerSetting
- InventoryAdjustment
- InventoryControlJournal
- Item
- ItemCategory
- ItemTaxGroup
- ItemTaxGroupTax
- JournalEntryHeader
- JournalEntryLine
- LinkedEntryPairs
- Log
- MainContraAccount
- Measurement
- OAuthAuthorizationRequests (identity)
- Partners
- PartnerShares
- Party
- PartyAliases
- PartyRefund
- PartyRefundAllocation
- PaymentTerm
- PersonalWorkspaces
- PurchaseInvoiceHeader
- PurchaseInvoiceLine
- PurchaseOrderHeader
- PurchaseOrderLine
- PurchaseReceiptHeader
- PurchaseReceiptLine
- ReceivableWriteOff
- RecordChanges
- RecurringOccurrences
- RecurringScheduleLines
- RecurringSchedules
- RefreshTokens (identity)
- SalesDeliveryHeader
- SalesDeliveryLine
- SalesInvoiceEmail
- SalesInvoiceHeader
- SalesInvoiceLine
- SalesOrderHeader
- SalesOrderLine
- SalesQuoteHeader
- SalesQuoteLine
- SalesReceiptHeader
- SalesReceiptLine
- SecurityAuditEvents (identity)
- SecurityGroup
- SecurityPermission
- SecurityRole
- SecurityRolePermission
- SecurityUserRole
- SequenceNumber
- SettlementApplication
- SettlementApplicationReversal
- SettlementCommandReceipt
- SupplierAdvance
- SupplierCreditNote
- SupplierCreditNoteLine
- SupplierReturnDispatch
- SupplierReturnDispatchLine
- Tax
- TaxFiling
- TaxGroup
- TaxGroupTax
- TrustedDevices (identity)
- User
- UserRecoveryCodes (identity)
- UserWebAuthnCredentials (identity)
- Vendor
- VendorContact
- VendorPayment
- WebAuthnChallenges (identity)
- WorkspaceAccessRequest
- WorkspaceApprovalRule
- WorkspaceLinks
- WorkspaceOperatingSettings
- WorkspacePolicyCoordination
- WriteOffRecovery
- YearEndCloseEvidence
- YearEndCloseRun
- YearEndCommandReceipt
- YearEndIssuanceDeclaration
- YearEndLifecycleEvent

## Tables

### Account

Entity `Core.Domain.Financials.Account`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountClassId | integer | yes |  |
| AccountCode | character varying(50) | yes |  |
| AccountName | character varying(200) | yes |  |
| ArchivedAt | timestamp without time zone | no |  |
| CompanyId | integer | yes |  |
| Description | character varying(200) | no |  |
| DrOrCrSide | integer | yes |  |
| IsCash | boolean | yes |  |
| IsContraAccount | boolean | yes |  |
| IsSuspenseOrClearing | boolean | yes |  |
| ParentAccountId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| RowVersion | bytea(8) | no | generated |

Primary key: Id.

Indexes:

- AccountClassId
- ParentAccountId
- unique PublicId
- unique CompanyId, AccountCode

Foreign keys:

- AccountClassId → AccountClass (Cascade, required)
- CompanyId → Company (Cascade, required)
- ParentAccountId → Account (default)

### AccountClass

Entity `Core.Domain.Financials.AccountClass`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Name | text | no |  |
| NormalBalance | text | no |  |

Primary key: Id.

### Address

Entity `Core.Domain.Address`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| City | text | no |  |
| CompanyId | integer | yes |  |
| No | text | no |  |
| Street | text | no |  |

Primary key: Id.

### AspNetRoleClaims

Entity `Microsoft.AspNetCore.Identity.IdentityRoleClaim<string>`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| ClaimType | text | no |  |
| ClaimValue | text | no |  |
| RoleId | text | yes |  |

Primary key: Id.

Indexes:

- RoleId

Foreign keys:

- RoleId → IdentityRole (Cascade, required)

### AspNetRoles

Entity `Microsoft.AspNetCore.Identity.IdentityRole`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | text | no |  |
| ConcurrencyStamp | text | no |  |
| Name | character varying(256) | no |  |
| NormalizedName | character varying(256) | no |  |

Primary key: Id.

Indexes:

- unique NormalizedName

### AspNetUserClaims

Entity `Microsoft.AspNetCore.Identity.IdentityUserClaim<string>`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| ClaimType | text | no |  |
| ClaimValue | text | no |  |
| UserId | text | yes |  |

Primary key: Id.

Indexes:

- UserId

Foreign keys:

- UserId → ApplicationUser (Cascade, required)

### AspNetUserLogins

Entity `Microsoft.AspNetCore.Identity.IdentityUserLogin<string>`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| LoginProvider | text | no |  |
| ProviderKey | text | no |  |
| ProviderDisplayName | text | no |  |
| UserId | text | yes |  |

Primary key: LoginProvider, ProviderKey.

Indexes:

- UserId

Foreign keys:

- UserId → ApplicationUser (Cascade, required)

### AspNetUserRoles

Entity `Microsoft.AspNetCore.Identity.IdentityUserRole<string>`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| UserId | text | no |  |
| RoleId | text | no |  |

Primary key: UserId, RoleId.

Indexes:

- RoleId

Foreign keys:

- RoleId → IdentityRole (Cascade, required)
- UserId → ApplicationUser (Cascade, required)

### AspNetUsers

Entity `Api.Data.ApplicationUser`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | text | no |  |
| AccessFailedCount | integer | yes |  |
| ConcurrencyStamp | text | no |  |
| DeletedAt | timestamp without time zone | no |  |
| Email | character varying(256) | no |  |
| EmailConfirmed | boolean | yes |  |
| LockoutEnabled | boolean | yes |  |
| LockoutEnd | timestamp with time zone | no |  |
| MfaReEnrollRequired | boolean | yes |  |
| NormalizedEmail | character varying(256) | no |  |
| NormalizedUserName | character varying(256) | no |  |
| PasswordHash | text | no |  |
| PhoneNumber | text | no |  |
| PhoneNumberConfirmed | boolean | yes |  |
| RefreshToken | text | no |  |
| RefreshTokenExpiryTime | timestamp without time zone | yes |  |
| SecurityStamp | text | no |  |
| TwoFactorEnabled | boolean | yes |  |
| UserName | character varying(256) | no |  |

Primary key: Id.

Indexes:

- NormalizedEmail
- unique NormalizedUserName

### AspNetUserTokens

Entity `Microsoft.AspNetCore.Identity.IdentityUserToken<string>`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| UserId | text | no |  |
| LoginProvider | text | no |  |
| Name | text | no |  |
| Value | text | no |  |

Primary key: UserId, LoginProvider, Name.

Foreign keys:

- UserId → ApplicationUser (Cascade, required)

### AssistantPseudonyms

Entity `Core.Domain.AssistantPseudonym`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| DisplayText | character varying(500) | no |  |
| ExpiresAt | timestamp without time zone | yes |  |
| Kind | character varying(32) | yes |  |
| LastUsedAt | timestamp without time zone | yes |  |
| PublicId | character varying(64) | yes |  |
| SessionId | character varying(128) | yes |  |
| Token | character varying(20) | yes |  |
| UserId | character varying(450) | yes |  |

Primary key: Id.

Indexes:

- ExpiresAt
- unique CompanyId, UserId, SessionId, Token

### AuditableAttribute

Entity `Core.Domain.Auditing.AuditableAttribute`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AttributeName | text | no |  |
| AuditableEntityId | integer | yes |  |
| EnableAudit | boolean | yes |  |

Primary key: Id.

Indexes:

- AuditableEntityId

Foreign keys:

- AuditableEntityId → AuditableEntity (Cascade, required)

### AuditableEntity

Entity `Core.Domain.Auditing.AuditableEntity`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| EnableAudit | boolean | yes |  |
| EntityName | text | no |  |

Primary key: Id.

### AuditLog

Entity `Core.Domain.Auditing.AuditLog`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AuditEventDateUTC | timestamp without time zone | yes |  |
| AuditEventType | integer | yes |  |
| CompanyId | integer | yes |  |
| FieldName | text | no |  |
| NewValue | text | no |  |
| OriginalValue | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| RecordId | text | no |  |
| TableName | text | no |  |
| UserName | text | no |  |

Primary key: Id.

Indexes:

- unique PublicId

### Bank

Entity `Core.Domain.Financials.Bank`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountId | integer | no |  |
| Address | text | no |  |
| ArchivedAt | timestamp without time zone | no |  |
| BankName | text | no |  |
| CompanyId | integer | yes |  |
| CurrencyCode | character varying(3) | no |  |
| Iban | text | no |  |
| IsActive | boolean | yes |  |
| IsDefault | boolean | yes |  |
| IsDefaultForPayments | boolean | yes |  |
| IsDefaultForReceipts | boolean | yes |  |
| Name | character varying(200) | yes |  |
| Number | text | no |  |
| OpeningBalance | decimal(18, 2) | no |  |
| OpeningBalanceDate | timestamp without time zone | no |  |
| OpeningBalanceGeneralLedgerHeaderId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| RoutingNumber | text | no |  |
| Swift | text | no |  |
| Type | integer | yes |  |

Primary key: Id.

Indexes:

- AccountId
- unique PublicId
- unique new[] { CompanyId, AccountId }, UX_Bank_Company_Account
- unique new[] { CompanyId, Name }, UX_Bank_Company_Name
- unique new[] { CompanyId }, UX_Bank_DefaultPayments
- unique new[] { CompanyId }, UX_Bank_DefaultReceipts

Foreign keys:

- AccountId → Account (default)

### BankReconciliation

Entity `Core.Domain.Financials.BankReconciliation`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| BankId | integer | yes |  |
| BeginningBalance | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| CreatedBy | character varying(100) | no |  |
| FinishedAt | timestamp without time zone | no |  |
| FinishedBy | character varying(100) | no |  |
| FinishedMaxGeneralLedgerHeaderId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReviewedAt | timestamp without time zone | no |  |
| ReviewedBy | character varying(100) | no |  |
| StatementEndDate | timestamp without time zone | yes |  |
| StatementEndingBalance | decimal(18, 2) | yes |  |
| Status | integer | yes |  |
| UndoReason | character varying(500) | no |  |
| UndoneAt | timestamp without time zone | no |  |
| UndoneBy | character varying(100) | no |  |
| Version | bigint | yes |  |

Primary key: Id.

Indexes:

- BankId
- CompanyId
- unique PublicId
- new[] { CompanyId, BankId, StatementEndDate }, IX_BankReconciliation_Company_Bank_EndDate
- unique new[] { CompanyId, BankId }, UX_BankReconciliation_OneDraft

Foreign keys:

- BankId → Bank (Restrict, required)

### BankReconciliationItem

Entity `Core.Domain.Financials.BankReconciliationItem`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| BankReconciliationId | integer | yes |  |
| CompanyId | integer | yes |  |
| DrCr | integer | yes |  |
| GeneralLedgerLineId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |

Primary key: Id.

Indexes:

- BankReconciliationId
- CompanyId
- GeneralLedgerLineId
- unique PublicId
- unique new[] { BankReconciliationId, GeneralLedgerLineId }, UX_BankReconciliationItem_Recon_Line

Foreign keys:

- BankReconciliationId → BankReconciliation (Cascade, required)
- GeneralLedgerLineId → GeneralLedgerLine (Restrict, required)

### BankStatementColumnMapping

Entity `Core.Domain.Financials.BankStatementColumnMapping`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| BankId | integer | yes |  |
| ColumnMapJson | text | yes |  |
| CompanyId | integer | yes |  |
| HeaderSignature | character varying(1000) | yes |  |
| UpdatedAt | timestamp without time zone | yes |  |

Primary key: Id.

Indexes:

- BankId
- CompanyId
- unique new[] { CompanyId, BankId, HeaderSignature }, UX_BankStatementColumnMapping_Company_Bank_Header

Foreign keys:

- BankId → Bank (Restrict, required)

### BankStatementDescriptionRule

Entity `Core.Domain.Financials.BankStatementDescriptionRule`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Action | integer | yes | generated, default 0 |
| CompanyId | integer | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| DescriptionKey | character varying(200) | yes |  |
| ExpenseAccountId | integer | no |  |
| LastUsedAt | timestamp without time zone | yes |  |
| PartnerId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| VendorId | integer | no |  |

Primary key: Id.

Indexes:

- CompanyId
- ExpenseAccountId
- PartnerId
- unique PublicId
- VendorId
- unique new[] { CompanyId, DescriptionKey }, UX_BankStatementDescriptionRule_Company_DescriptionKey

Foreign keys:

- ExpenseAccountId → Account (Restrict)
- PartnerId → Partner (Restrict)
- VendorId → Vendor (Restrict)

### BankStatementImport

Entity `Core.Domain.Financials.BankStatementImport`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| BankId | integer | yes |  |
| ColumnMapJson | text | no |  |
| CompanyId | integer | yes |  |
| FileName | character varying(260) | no |  |
| ImportedAt | timestamp without time zone | yes |  |
| ImportedBy | character varying(100) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Source | integer | yes |  |

Primary key: Id.

Indexes:

- BankId
- CompanyId
- unique PublicId
- new[] { CompanyId, BankId }, IX_BankStatementImport_Company_Bank

Foreign keys:

- BankId → Bank (Restrict, required)

### BankStatementLine

Entity `Core.Domain.Financials.BankStatementLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| BankId | integer | yes |  |
| BankStatementImportId | integer | yes |  |
| CompanyId | integer | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| DraftBillId | integer | no |  |
| ExcludedAt | timestamp without time zone | no |  |
| ExcludedBy | character varying(100) | no |  |
| ExclusionNote | character varying(500) | no |  |
| ExclusionReason | integer | no |  |
| ExternalId | character varying(200) | no |  |
| MatchedGeneralLedgerLineId | integer | no |  |
| Memo | character varying(500) | no |  |
| Payee | character varying(200) | no |  |
| PostedDate | timestamp without time zone | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Reference | character varying(100) | no |  |
| Source | integer | yes |  |

Primary key: Id.

Indexes:

- BankId
- BankStatementImportId
- CompanyId
- MatchedGeneralLedgerLineId
- unique PublicId
- new[] { CompanyId, BankId, ExcludedAt }, IX_BankStatementLine_Company_Bank_ExcludedAt
- new[] { CompanyId, BankId, PostedDate }, IX_BankStatementLine_Company_Bank_PostedDate
- unique new[] { CompanyId, BankId, Source, ExternalId }, UX_BankStatementLine_Company_Bank_Source_External

Foreign keys:

- BankId → Bank (Restrict, required)
- BankStatementImportId → BankStatementImport (Restrict, required)
- MatchedGeneralLedgerLineId → GeneralLedgerLine (Restrict)

### BankTransaction

Entity `Core.Domain.Financials.BankTransaction`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| BankId | integer | yes |  |
| CompanyId | integer | yes |  |
| ContraAccountId | integer | no |  |
| Date | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| Kind | integer | yes |  |
| Memo | character varying(500) | no |  |
| No | character varying(50) | yes |  |
| PartyId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReferenceNo | character varying(100) | no |  |
| ToBankId | integer | no |  |
| VoidGeneralLedgerHeaderId | integer | no |  |

Primary key: Id.

Indexes:

- BankId
- CompanyId
- ContraAccountId
- GeneralLedgerHeaderId
- PartyId
- unique PublicId
- ToBankId
- VoidGeneralLedgerHeaderId
- new[] { CompanyId, BankId, Date }, IX_BankTransaction_Company_Bank_Date
- unique new[] { CompanyId, No }, UX_BankTransaction_Company_No

Foreign keys:

- BankId → Bank (Restrict, required)
- ContraAccountId → Account (Restrict)
- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)
- PartyId → Party (Restrict)
- ToBankId → Bank (Restrict)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)

### BooksLockChange

Entity `Core.Domain.Financials.BooksLockChange`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| ChangedAt | timestamp without time zone | yes |  |
| ChangedBy | character varying(256) | yes |  |
| CompanyId | integer | yes |  |
| NewLockedThrough | date | no |  |
| PreviousLockedThrough | date | no |  |
| Reason | character varying(500) | no |  |

Primary key: Id.

Indexes:

- CompanyId

### CaptureAiMappingConsents

Entity `Core.Domain.CaptureAiMappingConsent`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| ConsentVersion | character varying(20) | yes |  |
| ConsentedAt | timestamp without time zone | yes |  |
| ConsentedByUserId | character varying(450) | yes |  |
| RevokedAt | timestamp without time zone | no |  |
| RevokedByUserId | character varying(450) | no |  |

Primary key: Id.

Indexes:

- unique CompanyId

### Company

Entity `Core.Domain.Company`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccessBootstrapAvailable | boolean | yes | generated, default false |
| ActivationState | character varying(32) | yes | generated, default "active" |
| ActiveModulesJson | text | no |  |
| BillingCustomerId | text | no |  |
| BillingManagedManually | boolean | yes |  |
| BillingProvider | text | no |  |
| BillingSubscriptionId | text | no |  |
| CRA | text | no |  |
| CancelAtPeriodEnd | boolean | yes |  |
| CompanyCode | text | no |  |
| CreatedAt | timestamp without time zone | yes |  |
| CreatedByUserId | text | no |  |
| CurrentPeriodEnd | timestamp without time zone | no |  |
| DeletedAt | timestamp without time zone | no |  |
| DisabledModulesJson | text | no |  |
| Name | text | yes |  |
| PaidAccessEndedAt | timestamp without time zone | no |  |
| PendingPlan | character varying(64) | no |  |
| Plan | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ShortName | text | yes |  |
| Slug | text | no |  |
| SubscriptionStatus | text | no |  |
| SubscriptionValidUntil | timestamp without time zone | no |  |
| Tier | text | no |  |

Primary key: Id.

Indexes:

- unique PublicId
- unique Slug

### CompanyCloseState

Entity `Core.Domain.Financials.CompanyCloseState`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountingRevision | bigint | yes |  |
| CompanyId | integer | yes |  |

Primary key: Id.

Indexes:

- unique CompanyId

### CompanyInvitation

Entity `Core.Domain.CompanyInvitation`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AcceptedAt | timestamp without time zone | no |  |
| AcceptedByUserId | text | no |  |
| CompanyId | integer | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| Email | text | yes |  |
| ExpiresAt | timestamp without time zone | yes |  |
| InvitedByUserId | text | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ResendCount | integer | yes |  |
| ResendWindowStart | timestamp without time zone | no |  |
| RevokedAt | timestamp without time zone | no |  |
| Role | integer | yes |  |
| SecurityRoleIdsJson | text | yes |  |
| TokenHash | text | yes |  |

Primary key: Id.

Indexes:

- unique PublicId
- unique TokenHash
- CompanyId, Email

Foreign keys:

- CompanyId → Company (Cascade, required)

### CompanyMember

Entity `Core.Domain.CompanyMember`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| InvitedByUserId | text | no |  |
| JoinedAt | timestamp without time zone | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Role | integer | yes |  |
| Status | integer | yes |  |
| UserId | text | yes |  |

Primary key: Id.

Indexes:

- unique PublicId
- UserId
- unique CompanyId, UserId

Foreign keys:

- CompanyId → Company (Cascade, required)

### CompanyMemberSecurityRole

Entity `Core.Domain.CompanyMemberSecurityRole`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccessProfileVersion | integer | no |  |
| CompanyMemberId | integer | yes |  |
| GrantOrigin | integer | yes | generated, default 0 |
| GrantedAtUtc | timestamp without time zone | no |  |
| GrantedByUserId | character varying(450) | no |  |
| SecurityRoleId | integer | yes |  |

Primary key: Id.

Indexes:

- SecurityRoleId
- unique CompanyMemberId, SecurityRoleId

Foreign keys:

- CompanyMemberId → CompanyMember (Cascade, required)
- SecurityRoleId → SecurityRole (Cascade, required)

### CompanySetting

Entity `Core.Domain.CompanySetting`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountingBasis | integer | yes | generated, default 1 |
| BooksLockedThrough | date | no |  |
| BooksStartDate | date | yes | generated, default new DateTime(1970, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified |
| BusinessEmail | text | no |  |
| BusinessPhone | text | no |  |
| CoaTemplateId | character varying(100) | yes | generated, default "legacy-default" |
| CompanyId | integer | yes |  |
| CreditsReturnsRefundsEnabled | boolean | yes | generated, default false |
| Currency | character varying(3) | yes | generated, default "PHP" |
| EntityType | integer | yes | generated, default 3 |
| FiscalYearPattern | integer | yes | generated, default 1 |
| FiscalYearStartMonth | integer | no |  |
| IdleTimeoutMinutes | integer | yes | generated, default 60 |
| IndustryTemplate | integer | yes | generated, default 1 |
| InventoryCostingMethod | integer | yes | generated, default 0 |
| LegalName | text | no |  |
| MfaGracePeriodEndsAt | timestamp without time zone | no |  |
| MfaPolicy | integer | yes | generated, default 0 |
| OnboardingChecklistDismissedAt | timestamp without time zone | no |  |
| OnboardingChecklistJson | text | no |  |
| PartnerAccountsFrom | date | no |  |
| PartnerSetupJournalEntryId | integer | no |  |
| RegistrationNumber | character varying(100) | no |  |
| RegistrationStatus | integer | yes | generated, default 0 |
| ReportingFramework | integer | yes | generated, default 1 |
| RequireMfaEveryLogin | boolean | yes | generated, default false |
| SalesInvoiceSettingsJson | text | no |  |
| TaxPeriodFrequency | integer | yes | generated, default 2 |
| TaxQuarterCycleStartMonth | integer | no |  |
| TaxRegime | integer | yes | generated, default 0 |
| Timezone | character varying(50) | yes | generated, default "UTC" |

Primary key: Id.

Indexes:

- CompanyId

Foreign keys:

- CompanyId → Company (Cascade, required)

### Contact

Entity `Core.Domain.Contact`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| ContactType | integer | yes |  |
| FirstName | text | no |  |
| LastName | text | no |  |
| MiddleName | text | no |  |
| PartyId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |

Primary key: Id.

Indexes:

- PartyId
- unique PublicId

Foreign keys:

- PartyId → Party (Cascade, required)

### Customer

Entity `Core.Domain.Sales.Customer`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountsReceivableAccountId | integer | no |  |
| ArchivedAt | timestamp without time zone | no |  |
| BillToContactId | integer | no |  |
| CompanyId | integer | yes |  |
| CustomerAdvancesAccountId | integer | no |  |
| IsSystem | boolean | yes |  |
| No | text | no |  |
| PartyId | integer | no |  |
| PaymentTermId | integer | no |  |
| PrimaryContactId | integer | no |  |
| PromptPaymentDiscountAccountId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| SalesAccountId | integer | no |  |
| SalesDiscountAccountId | integer | no |  |
| TaxGroupId | integer | no |  |

Primary key: Id.

Indexes:

- AccountsReceivableAccountId
- BillToContactId
- CustomerAdvancesAccountId
- PartyId
- PaymentTermId
- PrimaryContactId
- PromptPaymentDiscountAccountId
- unique PublicId
- SalesAccountId
- SalesDiscountAccountId
- TaxGroupId
- unique CompanyId, No

Foreign keys:

- AccountsReceivableAccountId → Account (default)
- BillToContactId → Contact (SetNull)
- CustomerAdvancesAccountId → Account (default)
- PartyId → Party (default)
- PaymentTermId → PaymentTerm (default)
- PrimaryContactId → Contact (default)
- PromptPaymentDiscountAccountId → Account (default)
- SalesAccountId → Account (default)
- SalesDiscountAccountId → Account (default)
- TaxGroupId → TaxGroup (default)

### CustomerAllocation

Entity `Core.Domain.Sales.CustomerAllocation`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| CustomerId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| SalesInvoiceHeaderId | integer | yes |  |
| SalesReceiptHeaderId | integer | yes |  |

Primary key: Id.

Indexes:

- CustomerId
- unique PublicId
- SalesInvoiceHeaderId
- SalesReceiptHeaderId

Foreign keys:

- CustomerId → Customer (NoAction, required)
- SalesInvoiceHeaderId → SalesInvoiceHeader (NoAction, required)
- SalesReceiptHeaderId → SalesReceiptHeader (NoAction, required)

### CustomerContact

Entity `Core.Domain.CustomerContact`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| ContactId | integer | yes |  |
| CustomerId | integer | yes |  |

Primary key: Id.

Indexes:

- ContactId
- CustomerId

Foreign keys:

- ContactId → Contact (Cascade, required)
- CustomerId → Customer (Cascade, required)

### CustomerCreditNote

Entity `Core.Domain.Sales.CustomerCreditNote`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AppliedAmount | decimal(18, 4) | yes |  |
| BillToJson | text | no |  |
| CompanyId | integer | yes |  |
| CurrencyCode | character varying(12) | yes |  |
| CurrencyPrecision | integer | yes |  |
| CustomerCreditLiabilityAccountId | integer | no |  |
| CustomerId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| EvidenceReference | character varying(500) | no |  |
| GeneralLedgerHeaderId | integer | no |  |
| Kind | integer | yes |  |
| No | character varying(64) | no |  |
| PostedAtUtc | timestamp without time zone | no |  |
| PostedBy | character varying(128) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Reason | character varying(500) | yes |  |
| ReceivableAccountId | integer | no |  |
| RefundedAmount | decimal(18, 4) | yes |  |
| ReturnGoodsWithoutRestock | boolean | yes |  |
| ReversalReason | character varying(500) | no |  |
| ReversedAtUtc | timestamp without time zone | no |  |
| ReversedBy | character varying(128) | no |  |
| ReviewedAtUtc | timestamp without time zone | no |  |
| ReviewedBy | character varying(128) | no |  |
| SalesReturnsAccountId | integer | no |  |
| SellerJson | text | no |  |
| SourceReference | character varying(128) | no |  |
| SourceSalesInvoiceHeaderId | integer | no |  |
| Status | integer | yes |  |
| SubmittedAtUtc | timestamp without time zone | no |  |
| SubmittedBy | character varying(128) | no |  |
| Subtotal | decimal(18, 4) | yes |  |
| TaxAmount | decimal(18, 4) | yes |  |
| TotalAmount | decimal(18, 4) | yes |  |
| Version | bigint | yes |  |
| VoidGeneralLedgerHeaderId | integer | no |  |

Primary key: Id.

Indexes:

- CustomerCreditLiabilityAccountId
- CustomerId
- GeneralLedgerHeaderId
- unique PublicId
- ReceivableAccountId
- SalesReturnsAccountId
- SourceSalesInvoiceHeaderId
- VoidGeneralLedgerHeaderId
- unique CompanyId, No

Foreign keys:

- CustomerCreditLiabilityAccountId → Account (Restrict)
- CustomerId → Customer (Restrict, required)
- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)
- ReceivableAccountId → Account (Restrict)
- SalesReturnsAccountId → Account (Restrict)
- SourceSalesInvoiceHeaderId → SalesInvoiceHeader (Restrict)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)

### CustomerCreditNoteLine

Entity `Core.Domain.Sales.CustomerCreditNoteLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CustomerCreditNoteId | integer | yes |  |
| Description | character varying(500) | yes |  |
| DiscountAmount | decimal(18, 4) | yes |  |
| IsShippingLine | boolean | yes |  |
| ItemId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Quantity | decimal(18, 4) | yes |  |
| SourceSalesInvoiceLineId | integer | no |  |
| Subtotal | decimal(18, 4) | yes |  |
| TaxAccountId | integer | no |  |
| TaxAmount | decimal(18, 4) | yes |  |
| TaxId | integer | no |  |
| TaxInclusiveSnapshot | boolean | yes |  |
| TaxRateSnapshot | decimal(18, 4) | yes |  |
| TotalAmount | decimal(18, 4) | yes |  |
| UnitPrice | decimal(18, 4) | yes |  |

Primary key: Id.

Indexes:

- CustomerCreditNoteId
- ItemId
- unique PublicId
- SourceSalesInvoiceLineId
- TaxAccountId
- TaxId

Foreign keys:

- CustomerCreditNoteId → CustomerCreditNote (Cascade, required)
- ItemId → Item (Restrict)
- SourceSalesInvoiceLineId → SalesInvoiceLine (Restrict)
- TaxAccountId → Account (Restrict)
- TaxId → Tax (Restrict)

### CustomerReturnReceipt

Entity `Core.Domain.Sales.CustomerReturnReceipt`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CustomerCreditNoteId | integer | no |  |
| CustomerId | integer | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| No | character varying(64) | no |  |
| Notes | character varying(500) | no |  |
| PostedAtUtc | timestamp without time zone | no |  |
| PostedBy | character varying(128) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReceiptDate | timestamp without time zone | yes |  |
| ReversalReason | character varying(500) | no |  |
| ReversedAtUtc | timestamp without time zone | no |  |
| ReversedBy | character varying(128) | no |  |
| SalesInvoiceHeaderId | integer | yes |  |
| Status | integer | yes |  |
| Version | bigint | yes |  |
| VoidGeneralLedgerHeaderId | integer | no |  |

Primary key: Id.

Indexes:

- CustomerCreditNoteId
- CustomerId
- GeneralLedgerHeaderId
- unique PublicId
- SalesInvoiceHeaderId
- VoidGeneralLedgerHeaderId
- unique CompanyId, No

Foreign keys:

- CustomerCreditNoteId → CustomerCreditNote (Restrict)
- CustomerId → Customer (Restrict, required)
- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)
- SalesInvoiceHeaderId → SalesInvoiceHeader (Restrict, required)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)

### CustomerReturnReceiptLine

Entity `Core.Domain.Sales.CustomerReturnReceiptLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CogsAccountId | integer | no |  |
| CompanyId | integer | yes |  |
| Condition | integer | yes |  |
| CustomerReturnReceiptId | integer | yes |  |
| InventoryAccountId | integer | no |  |
| InventoryControlJournalId | integer | no |  |
| ItemId | integer | yes |  |
| OriginalUnitCost | decimal(18, 4) | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Quantity | decimal(18, 4) | yes |  |
| RecoverableUnitCost | decimal(18, 4) | yes |  |
| SalesInvoiceLineId | integer | yes |  |
| TotalRestoredCost | decimal(18, 4) | yes |  |

Primary key: Id.

Indexes:

- CogsAccountId
- CustomerReturnReceiptId
- InventoryAccountId
- InventoryControlJournalId
- ItemId
- unique PublicId
- SalesInvoiceLineId

Foreign keys:

- CogsAccountId → Account (Restrict)
- CustomerReturnReceiptId → CustomerReturnReceipt (Cascade, required)
- InventoryAccountId → Account (Restrict)
- InventoryControlJournalId → InventoryControlJournal (Restrict)
- ItemId → Item (Restrict, required)
- SalesInvoiceLineId → SalesInvoiceLine (Restrict, required)

### DataProtectionKeys

Entity `Api.Data.DataProtectionKeyEntity`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| FriendlyName | text | yes |  |
| Xml | text | yes |  |

Primary key: Id.

Indexes:

- FriendlyName

### DocumentCaptureAiMappings

Entity `Core.Domain.DocumentCaptureAiMapping`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Attempts | integer | yes |  |
| CaptureId | integer | yes |  |
| CompanyId | integer | yes |  |
| CompletedAt | timestamp without time zone | no |  |
| ContentHash | character varying(64) | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| ExtractionGeneration | integer | yes |  |
| Kind | character varying(40) | yes |  |
| LatencyMs | integer | no |  |
| LeaseUntil | timestamp without time zone | no |  |
| MappedFieldsJson | character varying(65536) | no |  |
| MapperName | character varying(100) | no |  |
| MapperVersion | character varying(100) | no |  |
| Outcome | character varying(40) | no |  |
| ReservedAt | timestamp without time zone | no |  |
| ReservedPages | integer | yes |  |
| RuleHintsJson | character varying(16384) | no |  |
| RulesVersion | character varying(40) | yes |  |
| Status | character varying(20) | yes |  |

Primary key: Id.

Indexes:

- Status, LeaseUntil
- unique CompanyId, CaptureId, ExtractionGeneration
- CompanyId, ContentHash, Kind, RulesVersion, MapperVersion

Foreign keys:

- CompanyId, CaptureId → DocumentCapture (Cascade, required)

### DocumentCaptureAttempts

Entity `Core.Domain.DocumentCaptureAttempt`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CaptureId | integer | yes |  |
| CompanyId | integer | yes |  |
| Generation | integer | yes |  |
| ReservedAt | timestamp without time zone | yes |  |

Primary key: Id.

Indexes:

- ReservedAt
- unique CompanyId, CaptureId, Generation

Foreign keys:

- CompanyId, CaptureId → DocumentCapture (Cascade, required)

### DocumentCaptureBlobs

Entity `Core.Domain.DocumentCaptureBlob`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| CaptureId | integer | yes |  |
| CompanyId | integer | yes |  |
| DocumentBytes | bytea | yes |  |

Primary key: CaptureId.

Indexes:

- unique CompanyId, CaptureId

Foreign keys:

- Core.Domain.DocumentCaptureBlob, CompanyId, CaptureId → DocumentCapture (Cascade, required)

### DocumentCaptureLinks

Entity `Core.Domain.DocumentCaptureLink`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CaptureId | integer | yes |  |
| CompanyId | integer | yes |  |
| LinkedAt | timestamp without time zone | yes |  |
| LinkedBy | character varying(256) | yes |  |
| Role | character varying(20) | yes | generated, default "source" |
| TargetId | integer | yes |  |
| TargetType | character varying(30) | yes |  |
| TaxTreatment | character varying(64) | no |  |

Primary key: Id.

Indexes:

- unique CompanyId, CaptureId
- CompanyId, TargetType, TargetId
- unique CompanyId, CaptureId, TargetType, TargetId

Foreign keys:

- CompanyId, CaptureId → DocumentCapture (Cascade, required)

### DocumentCaptures

Entity `Core.Domain.DocumentCapture`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AcceptedAt | timestamp without time zone | no |  |
| AcceptedBy | character varying(256) | no |  |
| AcceptedFieldsJson | character varying(65536) | no |  |
| ArchivedAt | timestamp without time zone | no |  |
| ArchivedBy | character varying(256) | no |  |
| ByteCount | bigint | yes |  |
| BytesDeletedAt | timestamp without time zone | no |  |
| Category | character varying(40) | no |  |
| CompanyId | integer | yes |  |
| ContentHash | character varying(64) | yes |  |
| ContentType | character varying(100) | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| CreatedBy | character varying(256) | yes |  |
| DeletedAt | timestamp without time zone | no |  |
| DeletedBy | character varying(256) | no |  |
| DetectedDocumentCount | integer | no |  |
| DetectedKind | character varying(40) | no |  |
| DocumentDate | date | no |  |
| ErrorCode | character varying(80) | no |  |
| ExpiresAt | timestamp without time zone | yes |  |
| ExtractingStartedAt | timestamp without time zone | no |  |
| ExtractionGeneration | integer | yes |  |
| FieldsJson | character varying(65536) | no |  |
| FieldsWipedAt | timestamp without time zone | no |  |
| FileName | character varying(255) | no |  |
| FiledAt | timestamp without time zone | no |  |
| FiledBy | character varying(256) | no |  |
| Height | integer | no |  |
| IdempotencyKey | character varying(80) | no |  |
| Kind | character varying(40) | yes |  |
| LeaseExpiresAt | timestamp without time zone | no |  |
| NormalizationVersion | character varying(40) | yes |  |
| Notes | character varying(1000) | no |  |
| PageCount | integer | yes |  |
| ProviderName | character varying(100) | no |  |
| ProviderVersion | character varying(100) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| RawText | character varying(8000) | no |  |
| RejectedAt | timestamp without time zone | no |  |
| RejectedBy | character varying(256) | no |  |
| RequestFingerprint | character varying(64) | yes |  |
| SchemaVersion | integer | yes |  |
| SourceHash | character varying(64) | yes |  |
| Status | character varying(20) | yes |  |
| TextPageCount | integer | yes |  |
| Title | character varying(200) | no |  |
| WarningsJson | character varying(16384) | no |  |
| Width | integer | no |  |

Primary key: Id.

Indexes:

- ExpiresAt
- unique PublicId
- CompanyId, FiledAt
- unique CompanyId, IdempotencyKey
- unique CompanyId, PublicId
- CompanyId, SourceHash, Kind, SchemaVersion, CreatedAt

### DocumentExportRuns

Entity `Core.Domain.DocumentExportRun`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CompletedAt | timestamp without time zone | no |  |
| CreatedAt | timestamp without time zone | yes |  |
| FailureReason | character varying(200) | no |  |
| InventoryJson | text | yes |  |
| LastHeartbeatAt | timestamp without time zone | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| RequestedBy | character varying(256) | yes |  |
| SelectedBytes | bigint | yes |  |
| SelectedCount | integer | yes |  |
| SelectedRevision | bigint | yes |  |
| Status | character varying(20) | yes |  |
| StreamStartedAt | timestamp without time zone | no |  |
| WrittenCount | integer | yes |  |

Primary key: Id.

Indexes:

- unique CompanyId
- unique PublicId
- CompanyId, CreatedAt
- unique CompanyId, PublicId

Foreign keys:

- CompanyId → Company (Cascade, required)

### DocumentLibraryRevisions

Entity `Core.Domain.DocumentLibraryRevision`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| CompanyId | integer | yes |  |
| Revision | bigint | yes | generated, default 0L |

Primary key: CompanyId.

Foreign keys:

- CompanyId → Company (Cascade, required)

### DocumentNumberSeries

Entity `Core.Domain.DocumentNumberSeries`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| FinancialYearId | integer | yes |  |
| NextNumber | integer | yes |  |
| SequenceNumberType | integer | yes |  |

Primary key: Id.

Indexes:

- FinancialYearId
- unique CompanyId, SequenceNumberType, FinancialYearId

Foreign keys:

- FinancialYearId → FinancialYear (Restrict, required)

### DocumentUploadAdmissions

Entity `Core.Domain.DocumentUploadAdmission`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| ReservedAt | timestamp without time zone | yes |  |

Primary key: Id.

Indexes:

- ReservedAt
- CompanyId, ReservedAt

Foreign keys:

- CompanyId → Company (Cascade, required)

### DonationInvoiceHeader

Entity `Core.Domain.Donations.DonationInvoiceHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| DonorId | integer | yes |  |
| GlAccountId | integer | no |  |
| IsTaxReceiptIssued | boolean | yes |  |
| No | text | no |  |
| PaymentType | character varying(20) | no |  |
| Posted | boolean | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Purpose | text | no |  |
| ReferenceNo | text | no |  |
| TaxReceiptNo | text | no |  |

Primary key: Id.

Indexes:

- DonorId
- GlAccountId
- unique PublicId

Foreign keys:

- DonorId → Donor (NoAction, required)
- GlAccountId → Account (NoAction)

### DonationInvoiceLine

Entity `Core.Domain.Donations.DonationInvoiceLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | numeric(18,2) | yes |  |
| CompanyId | integer | yes |  |
| DonationInvoiceHeaderId | integer | yes |  |
| ItemId | integer | yes |  |
| MeasurementId | integer | yes |  |
| Notes | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Quantity | numeric(18,2) | yes |  |

Primary key: Id.

Indexes:

- DonationInvoiceHeaderId
- ItemId
- MeasurementId
- unique PublicId

Foreign keys:

- DonationInvoiceHeaderId → DonationInvoiceHeader (Cascade, required)
- ItemId → Item (Cascade, required)
- MeasurementId → Measurement (Cascade, required)

### Donors

Entity `Core.Domain.Donations.Donor`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CompanyName | character varying(200) | no |  |
| DonorType | character varying(10) | yes |  |
| Email | character varying(254) | yes |  |
| FirstName | character varying(100) | no |  |
| LastName | character varying(100) | no |  |
| PostalCode | character varying(7) | yes |  |
| Province | character varying(2) | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Street | character varying(200) | yes |  |
| Telephone | character varying(30) | yes |  |

Primary key: Id.

Indexes:

- unique PublicId

### EntitlementUsage

Entity `Core.Domain.EntitlementUsage`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| EntityId | integer | no |  |
| OccurredAt | timestamp without time zone | yes |  |
| Resource | character varying(50) | yes |  |

Primary key: Id.

Indexes:

- CompanyId, Resource, OccurredAt

### ExternalTokenRedemptions

Entity `Api.Data.ExternalTokenRedemption`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Provider | character varying(64) | no |  |
| TokenId | character varying(128) | no |  |
| ExpiresAtUtc | timestamp without time zone | yes |  |
| RedeemedAtUtc | timestamp without time zone | yes |  |

Primary key: Provider, TokenId.

Indexes:

- ExpiresAtUtc

### FinancialYear

Entity `Core.Domain.Financials.FinancialYear`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| ClosedAt | timestamp without time zone | no |  |
| ClosedBy | character varying(256) | no |  |
| ClosingGeneralLedgerHeaderId | integer | no |  |
| CompanyId | integer | yes |  |
| EndDate | timestamp without time zone | yes |  |
| FiscalYearCode | character varying(10) | yes |  |
| FiscalYearName | character varying(100) | yes |  |
| IsActive | boolean | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| StartDate | timestamp without time zone | yes |  |

Primary key: Id.

Indexes:

- unique PublicId

### GeneralLedgerHeader

Entity `Core.Domain.Financials.GeneralLedgerHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| Description | text | no |  |
| DocumentType | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReversedGeneralLedgerHeaderId | integer | no |  |
| SourceDocumentId | integer | no |  |

Primary key: Id.

Indexes:

- unique PublicId

### GeneralLedgerLine

Entity `Core.Domain.Financials.GeneralLedgerLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountId | integer | yes |  |
| Amount | decimal(18, 2) | yes |  |
| BankReconciliationId | integer | no |  |
| CompanyId | integer | yes |  |
| DrCr | integer | yes |  |
| GeneralLedgerHeaderId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |

Primary key: Id.

Indexes:

- AccountId
- BankReconciliationId
- GeneralLedgerHeaderId
- unique PublicId
- new[] { CompanyId, BankReconciliationId }, IX_GeneralLedgerLine_Company_BankReconciliationId

Foreign keys:

- AccountId → Account (Cascade, required)
- BankReconciliationId → BankReconciliation (Restrict)
- GeneralLedgerHeaderId → GeneralLedgerHeader (Cascade, required)

### GeneralLedgerSetting

Entity `Core.Domain.Financials.GeneralLedgerSetting`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| BadDebtRecoveryAccountId | integer | no |  |
| CompanyId | integer | yes |  |
| CustomerCreditLiabilityAccountId | integer | no |  |
| GoodsReceiptNoteClearingAccountId | integer | no |  |
| ImpairmentExpenseAccountId | integer | no |  |
| IncomeSummaryAccountId | integer | no |  |
| PayableAccountId | integer | no |  |
| PermanentAccountId | integer | no |  |
| PurchaseDiscountAccountId | integer | no |  |
| ReceivableLossAllowanceAccountId | integer | no |  |
| ReturnValuationDifferenceAccountId | integer | no |  |
| SalesDiscountAccountId | integer | no |  |
| SalesReturnsAllowancesAccountId | integer | no |  |
| ShippingChargeAccountId | integer | no |  |
| SupplierAdvanceAccountId | integer | no |  |
| SupplierCreditAssetAccountId | integer | no |  |
| SupplierReturnClearingAccountId | integer | no |  |

Primary key: Id.

Indexes:

- BadDebtRecoveryAccountId
- CompanyId
- CustomerCreditLiabilityAccountId
- GoodsReceiptNoteClearingAccountId
- ImpairmentExpenseAccountId
- IncomeSummaryAccountId
- PayableAccountId
- PermanentAccountId
- PurchaseDiscountAccountId
- ReceivableLossAllowanceAccountId
- ReturnValuationDifferenceAccountId
- SalesDiscountAccountId
- SalesReturnsAllowancesAccountId
- ShippingChargeAccountId
- SupplierAdvanceAccountId
- SupplierCreditAssetAccountId
- SupplierReturnClearingAccountId

Foreign keys:

- BadDebtRecoveryAccountId → Account (Restrict)
- CompanyId → Company (Cascade, required)
- CustomerCreditLiabilityAccountId → Account (Restrict)
- GoodsReceiptNoteClearingAccountId → Account (default)
- ImpairmentExpenseAccountId → Account (Restrict)
- IncomeSummaryAccountId → Account (default)
- PayableAccountId → Account (default)
- PermanentAccountId → Account (default)
- PurchaseDiscountAccountId → Account (default)
- ReceivableLossAllowanceAccountId → Account (Restrict)
- ReturnValuationDifferenceAccountId → Account (Restrict)
- SalesDiscountAccountId → Account (default)
- SalesReturnsAllowancesAccountId → Account (Restrict)
- ShippingChargeAccountId → Account (default)
- SupplierAdvanceAccountId → Account (Restrict)
- SupplierCreditAssetAccountId → Account (Restrict)
- SupplierReturnClearingAccountId → Account (Restrict)

### InventoryAdjustment

Entity `Core.Domain.Items.InventoryAdjustment`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| InventoryControlJournalId | integer | no |  |
| ItemId | integer | yes |  |
| Memo | text | no |  |
| No | text | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| QuantityChange | decimal(18, 4) | yes |  |
| Reason | text | yes |  |
| UnitCost | decimal(18, 4) | no |  |

Primary key: Id.

Indexes:

- GeneralLedgerHeaderId
- InventoryControlJournalId
- ItemId
- unique PublicId

Foreign keys:

- GeneralLedgerHeaderId → GeneralLedgerHeader (default)
- InventoryControlJournalId → InventoryControlJournal (default)
- ItemId → Item (Cascade, required)

### InventoryControlJournal

Entity `Core.Domain.Items.InventoryControlJournal`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| DocumentId | integer | no |  |
| DocumentType | integer | yes |  |
| INQty | decimal(18, 4) | no |  |
| IsReverse | boolean | yes |  |
| ItemId | integer | yes |  |
| MeasurementId | integer | yes |  |
| Memo | text | no |  |
| OUTQty | decimal(18, 4) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| TotalAmount | decimal(18, 2) | no |  |
| TotalCost | decimal(18, 2) | no |  |
| UnitCost | decimal(18, 4) | no |  |

Primary key: Id.

Indexes:

- ItemId
- MeasurementId
- unique PublicId

Foreign keys:

- ItemId → Item (Cascade, required)
- MeasurementId → Measurement (Cascade, required)

### Item

Entity `Core.Domain.Items.Item`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| ArchivedAt | timestamp without time zone | no |  |
| AverageCost | decimal(18, 4) | yes | generated, default 0m |
| Code | text | no |  |
| CompanyId | integer | yes |  |
| Cost | decimal(18, 2) | no |  |
| CostOfGoodsSoldAccountId | integer | no |  |
| Description | text | no |  |
| InventoryAccountId | integer | no |  |
| InventoryAdjustmentAccountId | integer | no |  |
| ItemCategoryId | integer | no |  |
| ItemTaxGroupId | integer | no |  |
| No | text | no |  |
| PreferredVendorId | integer | no |  |
| Price | decimal(18, 2) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseDescription | text | no |  |
| PurchaseMeasurementId | integer | no |  |
| QuantityOnHand | decimal(18, 4) | yes | generated, default 0m |
| SalesAccountId | integer | no |  |
| SellDescription | text | no |  |
| SellMeasurementId | integer | no |  |
| SmallestMeasurementId | integer | no |  |
| StockValue | decimal(18, 2) | yes | generated, default 0m |

Primary key: Id.

Indexes:

- CostOfGoodsSoldAccountId
- InventoryAccountId
- InventoryAdjustmentAccountId
- ItemCategoryId
- ItemTaxGroupId
- PreferredVendorId
- unique PublicId
- PurchaseMeasurementId
- SalesAccountId
- SellMeasurementId
- SmallestMeasurementId
- unique CompanyId, No

Foreign keys:

- CostOfGoodsSoldAccountId → Account (default)
- InventoryAccountId → Account (default)
- InventoryAdjustmentAccountId → Account (default)
- ItemCategoryId → ItemCategory (default)
- ItemTaxGroupId → ItemTaxGroup (default)
- PreferredVendorId → Vendor (default)
- PurchaseMeasurementId → Measurement (default)
- SalesAccountId → Account (default)
- SellMeasurementId → Measurement (default)
- SmallestMeasurementId → Measurement (default)

### ItemCategory

Entity `Core.Domain.Items.ItemCategory`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AdjustmentAccountId | integer | no |  |
| AssemblyAccountId | integer | no |  |
| CompanyId | integer | yes |  |
| CostOfGoodsSoldAccountId | integer | no |  |
| InventoryAccountId | integer | no |  |
| ItemType | integer | yes |  |
| MeasurementId | integer | no |  |
| Name | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| SalesAccountId | integer | no |  |

Primary key: Id.

Indexes:

- AdjustmentAccountId
- AssemblyAccountId
- CostOfGoodsSoldAccountId
- InventoryAccountId
- MeasurementId
- unique PublicId
- SalesAccountId

Foreign keys:

- AdjustmentAccountId → Account (default)
- AssemblyAccountId → Account (default)
- CostOfGoodsSoldAccountId → Account (default)
- InventoryAccountId → Account (default)
- MeasurementId → Measurement (default)
- SalesAccountId → Account (default)

### ItemTaxGroup

Entity `Core.Domain.TaxSystem.ItemTaxGroup`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| IsFullyExempt | boolean | yes |  |
| Name | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |

Primary key: Id.

Indexes:

- unique PublicId

### ItemTaxGroupTax

Entity `Core.Domain.TaxSystem.ItemTaxGroupTax`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| IsExempt | boolean | yes |  |
| ItemTaxGroupId | integer | yes |  |
| TaxId | integer | yes |  |

Primary key: Id.

Indexes:

- ItemTaxGroupId
- TaxId

Foreign keys:

- ItemTaxGroupId → ItemTaxGroup (Cascade, required)
- TaxId → Tax (Cascade, required)

### JournalEntryHeader

Entity `Core.Domain.Financials.JournalEntryHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AdjustsFiscalYearId | integer | no |  |
| CompanyId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| Memo | text | no |  |
| PartyId | integer | no |  |
| Posted | boolean | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReferenceNo | text | no |  |
| SourceKey | character varying(200) | no |  |
| SourceSystem | character varying(32) | no |  |
| VoucherType | integer | no |  |

Primary key: Id.

Indexes:

- AdjustsFiscalYearId
- GeneralLedgerHeaderId
- PartyId
- unique PublicId
- unique CompanyId, SourceSystem, SourceKey

Foreign keys:

- AdjustsFiscalYearId → FinancialYear (default)
- GeneralLedgerHeaderId → GeneralLedgerHeader (default)
- PartyId → Party (default)

### JournalEntryLine

Entity `Core.Domain.Financials.JournalEntryLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountId | integer | yes |  |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| DrCr | integer | yes |  |
| JournalEntryHeaderId | integer | yes |  |
| Memo | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |

Primary key: Id.

Indexes:

- AccountId
- JournalEntryHeaderId
- unique PublicId

Foreign keys:

- AccountId → Account (Cascade, required)
- JournalEntryHeaderId → JournalEntryHeader (Cascade, required)

### LinkedEntryPairs

Entity `Core.Domain.LinkedEntryPair`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CreatedAtUtc | timestamp without time zone | yes |  |
| ExchangeRate | decimal(18, 8) | yes |  |
| IdempotencyKey | character varying(100) | no |  |
| Kind | character varying(32) | yes |  |
| MirrorAmount | decimal(18, 2) | yes |  |
| MirrorCompanyId | integer | yes |  |
| MirrorCurrency | character varying(3) | yes |  |
| MirrorJournalId | integer | no |  |
| OwnerUserId | character varying(450) | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| SourceAmount | decimal(18, 2) | yes |  |
| SourceCompanyId | integer | yes |  |
| SourceCurrency | character varying(3) | yes |  |
| SourceJournalId | integer | no |  |
| State | character varying(32) | yes |  |
| StatementLineId | integer | no |  |
| WorkBankAccountId | integer | yes |  |

Primary key: Id.

Indexes:

- unique PublicId
- unique StatementLineId
- unique MirrorCompanyId, MirrorJournalId
- unique SourceCompanyId, IdempotencyKey
- unique SourceCompanyId, SourceJournalId

### Log

Entity `Core.Domain.Log`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CallSite | text | no |  |
| CompanyId | integer | yes |  |
| Exception | text | no |  |
| Level | text | no |  |
| Logger | text | no |  |
| Message | text | no |  |
| StackTrace | text | no |  |
| Thread | text | no |  |
| TimeStamp | timestamp without time zone | yes |  |
| Username | text | no |  |

Primary key: Id.

### MainContraAccount

Entity `Core.Domain.Financials.MainContraAccount`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| MainAccountId | integer | yes |  |
| RelatedContraAccountId | integer | yes |  |

Primary key: Id.

Indexes:

- unique MainAccountId
- RelatedContraAccountId

Foreign keys:

- Core.Domain.Financials.MainContraAccount, MainAccountId → Account (NoAction, required)
- RelatedContraAccountId → Account (Cascade, required)

### Measurement

Entity `Core.Domain.Items.Measurement`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Code | text | no |  |
| CompanyId | integer | yes |  |
| Description | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |

Primary key: Id.

Indexes:

- unique PublicId

### OAuthAuthorizationRequests

Entity `Api.Data.OAuthAuthorizationRequest`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | character varying(64) | no |  |
| ClientId | character varying(64) | yes |  |
| CodeChallenge | character varying(128) | yes |  |
| CodeHash | character varying(128) | no |  |
| ConsumedAt | timestamp without time zone | no |  |
| CreatedAt | timestamp without time zone | yes |  |
| DeniedAt | timestamp without time zone | no |  |
| DeviceLabel | character varying(200) | no |  |
| ExpiresAt | timestamp without time zone | yes |  |
| IssuedRefreshFamilyId | character varying(64) | no |  |
| RedirectUri | character varying(500) | yes |  |
| Scope | character varying(256) | yes |  |
| State | character varying(256) | yes |  |
| UserId | character varying(450) | no |  |

Primary key: Id.

Indexes:

- ClientId
- CodeHash
- ExpiresAt

### Partners

Entity `Core.Domain.Financials.Partner`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| ArchivedAt | timestamp without time zone | no |  |
| CapitalAccountId | integer | yes |  |
| CompanyId | integer | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| CreatedBy | character varying(256) | yes |  |
| DrawingsAccountId | integer | yes |  |
| Name | character varying(100) | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| RowVersion | bytea | yes |  |

Primary key: Id.

Indexes:

- unique PublicId
- unique CompanyId, CapitalAccountId
- unique CompanyId, DrawingsAccountId
- unique CompanyId, Name

### PartnerShares

Entity `Core.Domain.Financials.PartnerShare`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| FinancialYearId | integer | yes |  |
| PartnerId | integer | yes |  |
| CompanyId | integer | yes |  |
| Percent | decimal(7,4) | yes |  |

Primary key: FinancialYearId, PartnerId.

Indexes:

- PartnerId

Foreign keys:

- FinancialYearId → FinancialYear (Cascade, required)
- PartnerId → Partner (Cascade, required)

### Party

Entity `Core.Domain.Party`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyCountry | text | no |  |
| CompanyId | integer | yes |  |
| CompanyPostalCode | text | no |  |
| CompanyProvince | text | no |  |
| CompanyStreet | text | no |  |
| Email | text | no |  |
| Fax | text | no |  |
| IsActive | boolean | yes |  |
| Name | text | no |  |
| PartyType | integer | yes |  |
| Phone | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ShippingCountry | text | no |  |
| ShippingPostalCode | text | no |  |
| ShippingProvince | text | no |  |
| ShippingStreet | text | no |  |
| Website | text | no |  |

Primary key: Id.

Indexes:

- unique PublicId

### PartyAliases

Entity `Core.Domain.PartyAlias`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| CreatedBy | character varying(256) | yes |  |
| NormalizedAlias | character varying(200) | yes |  |
| PartyId | integer | yes |  |
| Role | character varying(20) | yes |  |

Primary key: Id.

Indexes:

- PartyId
- CompanyId, PartyId, Role
- unique CompanyId, Role, NormalizedAlias

Foreign keys:

- PartyId → Party (Cascade, required)

### PartyRefund

Entity `Core.Domain.Financials.PartyRefund`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 4) | yes |  |
| BankAccountId | integer | yes |  |
| BankId | integer | yes |  |
| CompanyId | integer | yes |  |
| CurrencyCode | character varying(12) | yes |  |
| CurrencyPrecision | integer | yes |  |
| CustomerId | integer | no |  |
| Date | timestamp without time zone | yes |  |
| Direction | integer | yes |  |
| EvidenceReference | character varying(500) | no |  |
| ExternalReference | character varying(128) | no |  |
| GeneralLedgerHeaderId | integer | no |  |
| No | character varying(64) | no |  |
| PaymentMethod | character varying(64) | yes |  |
| PostedAtUtc | timestamp without time zone | no |  |
| PostedBy | character varying(128) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReversalReason | character varying(500) | no |  |
| ReversedAtUtc | timestamp without time zone | no |  |
| ReversedBy | character varying(128) | no |  |
| ReviewedAtUtc | timestamp without time zone | no |  |
| ReviewedBy | character varying(128) | no |  |
| Status | integer | yes |  |
| SubmittedAtUtc | timestamp without time zone | no |  |
| SubmittedBy | character varying(128) | no |  |
| VendorId | integer | no |  |
| Version | bigint | yes |  |
| VoidGeneralLedgerHeaderId | integer | no |  |

Primary key: Id.

Indexes:

- BankId
- CustomerId
- GeneralLedgerHeaderId
- unique PublicId
- VendorId
- VoidGeneralLedgerHeaderId
- unique CompanyId, No

Foreign keys:

- BankId → Bank (Restrict, required)
- CustomerId → Customer (Restrict)
- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)
- VendorId → Vendor (Restrict)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)

### PartyRefundAllocation

Entity `Core.Domain.Financials.PartyRefundAllocation`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 4) | yes |  |
| CompanyId | integer | yes |  |
| CustomerCreditNoteId | integer | no |  |
| PartyRefundId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| SourceAccountId | integer | yes |  |
| SourceType | integer | yes |  |
| SupplierAdvanceId | integer | no |  |
| SupplierCreditNoteId | integer | no |  |

Primary key: Id.

Indexes:

- CustomerCreditNoteId
- PartyRefundId
- unique PublicId
- SupplierAdvanceId
- SupplierCreditNoteId

Foreign keys:

- CustomerCreditNoteId → CustomerCreditNote (Restrict)
- PartyRefundId → PartyRefund (Cascade, required)
- SupplierAdvanceId → SupplierAdvance (Restrict)
- SupplierCreditNoteId → SupplierCreditNote (Restrict)

### PaymentTerm

Entity `Core.Domain.PaymentTerm`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Description | text | no |  |
| DueAfterDays | integer | no |  |
| IsActive | boolean | yes |  |
| PaymentType | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |

Primary key: Id.

Indexes:

- unique PublicId

### PersonalWorkspaces

Entity `Core.Domain.PersonalWorkspace`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CreatedAtUtc | timestamp without time zone | yes |  |
| OwnerUserId | character varying(450) | yes |  |

Primary key: Id.

Indexes:

- unique CompanyId
- unique OwnerUserId

Foreign keys:

- CompanyId → Company (Cascade, required)

### PurchaseInvoiceHeader

Entity `Core.Domain.Purchases.PurchaseInvoiceHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AdvanceAppliedAmount | decimal(18, 4) | yes | generated, default 0m |
| ApprovedAt | timestamp without time zone | no |  |
| ApprovedBy | text | no |  |
| BillFromJson | text | no |  |
| CompanyId | integer | yes |  |
| CreditedAmount | decimal(18, 4) | yes | generated, default 0m |
| Date | timestamp without time zone | yes |  |
| Description | text | no |  |
| DueDate | timestamp without time zone | no |  |
| GeneralLedgerHeaderId | integer | no |  |
| No | text | no |  |
| Notes | text | no |  |
| PayableAccountId | integer | no |  |
| PaymentTermId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReferenceNo | text | no |  |
| SourceDocumentType | integer | no |  |
| Status | integer | no |  |
| VendorId | integer | no |  |
| VendorInvoiceNo | text | yes |  |
| Version | bigint | yes | generated, default 0L |
| VoidGeneralLedgerHeaderId | integer | no |  |
| VoidReason | text | no |  |
| VoidedAt | timestamp without time zone | no |  |
| VoidedBy | text | no |  |

Primary key: Id.

Indexes:

- GeneralLedgerHeaderId
- PayableAccountId
- unique PublicId
- VendorId
- VoidGeneralLedgerHeaderId

Foreign keys:

- GeneralLedgerHeaderId → GeneralLedgerHeader (default)
- PayableAccountId → Account (default)
- VendorId → Vendor (default)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (default)

### PurchaseInvoiceLine

Entity `Core.Domain.Purchases.PurchaseInvoiceLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountId | integer | no |  |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Cost | decimal(18, 2) | no |  |
| Description | text | no |  |
| Discount | decimal(18, 2) | no |  |
| InventoryControlJournalId | integer | no |  |
| ItemId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseInvoiceHeaderId | integer | yes |  |
| PurchaseOrderLineId | integer | no |  |
| Quantity | decimal(18, 2) | yes |  |
| ReceivedQuantity | decimal(18, 2) | no |  |
| TaxAmount | decimal(18, 2) | yes |  |
| TaxGroupId | integer | no |  |
| TaxId | integer | no |  |

Primary key: Id.

Indexes:

- AccountId
- InventoryControlJournalId
- ItemId
- unique PublicId
- PurchaseInvoiceHeaderId
- PurchaseOrderLineId
- TaxId

Foreign keys:

- AccountId → Account (default)
- InventoryControlJournalId → InventoryControlJournal (default)
- ItemId → Item (Cascade, required)
- PurchaseInvoiceHeaderId → PurchaseInvoiceHeader (Cascade, required)
- PurchaseOrderLineId → PurchaseOrderLine (default)
- TaxId → Tax (default)

### PurchaseOrderHeader

Entity `Core.Domain.Purchases.PurchaseOrderHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| Description | text | no |  |
| No | text | no |  |
| PaymentTermId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseInvoiceHeaderId | integer | no |  |
| ReferenceNo | text | no |  |
| Status | integer | no |  |
| VendorId | integer | no |  |

Primary key: Id.

Indexes:

- unique PublicId
- PurchaseInvoiceHeaderId
- VendorId

Foreign keys:

- PurchaseInvoiceHeaderId → PurchaseInvoiceHeader (default)
- VendorId → Vendor (default)

### PurchaseOrderLine

Entity `Core.Domain.Purchases.PurchaseOrderLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Cost | decimal(18, 2) | yes |  |
| Discount | decimal(18, 2) | yes |  |
| ItemId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseOrderHeaderId | integer | yes |  |
| Quantity | decimal(18, 2) | yes |  |
| TaxGroupId | integer | no |  |

Primary key: Id.

Indexes:

- ItemId
- unique PublicId
- PurchaseOrderHeaderId

Foreign keys:

- ItemId → Item (Cascade, required)
- PurchaseOrderHeaderId → PurchaseOrderHeader (Cascade, required)

### PurchaseReceiptHeader

Entity `Core.Domain.Purchases.PurchaseReceiptHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| No | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| VendorId | integer | yes |  |

Primary key: Id.

Indexes:

- GeneralLedgerHeaderId
- unique PublicId
- VendorId

Foreign keys:

- GeneralLedgerHeaderId → GeneralLedgerHeader (default)
- VendorId → Vendor (Cascade, required)

### PurchaseReceiptLine

Entity `Core.Domain.Purchases.PurchaseReceiptLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Cost | decimal(18, 2) | yes |  |
| Discount | decimal(18, 2) | yes |  |
| InventoryControlJournalId | integer | no |  |
| ItemId | integer | yes |  |
| MeasurementId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseInvoiceLineId | integer | no |  |
| PurchaseReceiptHeaderId | integer | yes |  |
| Quantity | decimal(18, 2) | yes |  |
| ReceivedQuantity | decimal(18, 2) | yes |  |

Primary key: Id.

Indexes:

- InventoryControlJournalId
- ItemId
- MeasurementId
- unique PublicId
- PurchaseInvoiceLineId
- PurchaseReceiptHeaderId

Foreign keys:

- InventoryControlJournalId → InventoryControlJournal (default)
- ItemId → Item (Cascade, required)
- MeasurementId → Measurement (Cascade, required)
- PurchaseInvoiceLineId → PurchaseInvoiceLine (default)
- PurchaseReceiptHeaderId → PurchaseReceiptHeader (Cascade, required)

### ReceivableWriteOff

Entity `Core.Domain.Sales.ReceivableWriteOff`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AllowanceAllocatedAmount | decimal(18, 4) | yes |  |
| Amount | decimal(18, 4) | yes |  |
| CollectionEvidence | character varying(500) | yes |  |
| CompanyId | integer | yes |  |
| CurrencyCode | character varying(12) | yes |  |
| CustomerId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| ImpairmentExpenseAccountId | integer | no |  |
| ImpairmentShortfallAmount | decimal(18, 4) | yes |  |
| LossAllowanceAccountId | integer | no |  |
| No | character varying(64) | no |  |
| PolicySnapshotJson | text | no |  |
| PostedAtUtc | timestamp without time zone | no |  |
| PostedBy | character varying(128) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Reason | character varying(500) | yes |  |
| ReceivableAccountId | integer | no |  |
| RecoveredAmount | decimal(18, 4) | yes |  |
| ReversalReason | character varying(500) | no |  |
| ReversedAtUtc | timestamp without time zone | no |  |
| ReversedBy | character varying(128) | no |  |
| ReviewedAtUtc | timestamp without time zone | no |  |
| ReviewedBy | character varying(128) | no |  |
| SalesInvoiceHeaderId | integer | yes |  |
| Status | integer | yes |  |
| SubmittedAtUtc | timestamp without time zone | no |  |
| SubmittedBy | character varying(128) | no |  |
| Version | bigint | yes |  |
| VoidGeneralLedgerHeaderId | integer | no |  |

Primary key: Id.

Indexes:

- CustomerId
- GeneralLedgerHeaderId
- unique PublicId
- SalesInvoiceHeaderId
- VoidGeneralLedgerHeaderId
- unique CompanyId, No

Foreign keys:

- CustomerId → Customer (Restrict, required)
- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)
- SalesInvoiceHeaderId → SalesInvoiceHeader (Restrict, required)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)

### RecordChanges

Entity `Core.Domain.Auditing.RecordChange`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | bigint | yes | identity |
| Action | character varying(16) | yes |  |
| ActorKind | character varying(16) | yes |  |
| ActorUserId | text | no |  |
| ChangesJson | text | yes |  |
| CompanyId | integer | yes |  |
| CorrelationId | character varying(128) | yes |  |
| EntityId | integer | yes |  |
| EntityType | character varying(120) | yes |  |
| IpAddress | text | no |  |
| OccurredAt | timestamp without time zone | yes |  |
| ParentEntityId | integer | no |  |
| ParentEntityType | character varying(120) | no |  |

Primary key: Id.

Indexes:

- CompanyId, OccurredAt
- CompanyId, ActorUserId, OccurredAt
- CompanyId, EntityType, EntityId
- CompanyId, ParentEntityType, ParentEntityId

### RecurringOccurrences

Entity `Core.Domain.Recurring.RecurringOccurrence`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| ActionBy | character varying(256) | no |  |
| AttemptCount | integer | yes |  |
| CompanyId | integer | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| DocumentDate | date | yes |  |
| DueDate | date | no |  |
| ErrorCode | character varying(50) | no |  |
| ErrorMessage | character varying(2000) | no |  |
| GuardFailureReason | character varying(500) | no |  |
| IdempotencyKey | character varying(100) | yes |  |
| LeasedBy | character varying(100) | no |  |
| LeasedUntil | timestamp without time zone | no |  |
| PeriodEnd | date | yes |  |
| PeriodStart | date | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseInvoiceId | integer | no |  |
| RecurringScheduleId | integer | yes |  |
| SalesInvoiceId | integer | no |  |
| ScheduledRunDate | date | yes |  |
| SeriesAdvanced | boolean | yes |  |
| SkipReason | character varying(500) | no |  |
| Status | integer | yes |  |
| UpdatedAt | timestamp without time zone | no |  |

Primary key: Id.

Indexes:

- IdempotencyKey
- unique PublicId
- PurchaseInvoiceId
- RecurringScheduleId
- SalesInvoiceId
- new[] { CompanyId, Status, DocumentDate }, IX_RecurringOccurrence_Company_Status_DocumentDate
- new[] { CompanyId, Status, LeasedUntil }, IX_RecurringOccurrence_Company_Status_Lease
- unique new[] { CompanyId, RecurringScheduleId, ScheduledRunDate }, UX_RecurringOccurrence_Company_Schedule_RunDate

Foreign keys:

- PurchaseInvoiceId → PurchaseInvoiceHeader (Restrict)
- RecurringScheduleId → RecurringSchedule (Restrict, required)
- SalesInvoiceId → SalesInvoiceHeader (Restrict)

### RecurringScheduleLines

Entity `Core.Domain.Recurring.RecurringScheduleLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountId | integer | no |  |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Description | character varying(500) | no |  |
| Discount | decimal(18, 4) | yes | generated, default 0m |
| DiscountType | integer | yes | generated, default 0 |
| ItemId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Quantity | decimal(18, 4) | yes | generated, default 1m |
| RecurringScheduleId | integer | yes |  |
| SortOrder | integer | yes |  |
| TaxId | integer | no |  |

Primary key: Id.

Indexes:

- AccountId
- CompanyId
- ItemId
- unique PublicId
- RecurringScheduleId
- TaxId

Foreign keys:

- AccountId → Account (Restrict)
- ItemId → Item (Restrict)
- RecurringScheduleId → RecurringSchedule (Cascade, required)
- TaxId → Tax (Restrict)

### RecurringSchedules

Entity `Core.Domain.Recurring.RecurringSchedule`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Action | integer | yes |  |
| AutomationEnabledAt | timestamp without time zone | no |  |
| AutomationEnabledBy | character varying(256) | no |  |
| Cadence | integer | yes |  |
| CompanyId | integer | yes |  |
| ConsecutiveFailures | integer | yes |  |
| DayOfMonth | integer | no |  |
| EndDate | date | no |  |
| Interval | integer | yes |  |
| Kind | integer | yes |  |
| MaxOccurrences | integer | no |  |
| Name | character varying(200) | yes |  |
| NeedsAttention | boolean | yes |  |
| NextRunDate | date | no |  |
| Notes | character varying(2000) | no |  |
| OccurrenceCount | integer | yes |  |
| PartyId | integer | yes |  |
| PaymentInstructions | character varying(2000) | no |  |
| PaymentTermId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| RecognitionMode | integer | yes |  |
| ServicePeriodMode | integer | yes |  |
| StartDate | date | yes |  |
| Status | integer | yes |  |
| VendorInvoiceNumberPattern | character varying(100) | no |  |

Primary key: Id.

Indexes:

- CompanyId
- unique PublicId
- new[] { CompanyId, Kind, PartyId }, IX_RecurringSchedule_Company_Kind_Party
- new[] { CompanyId, NextRunDate }, IX_RecurringSchedule_Company_NextRunDate
- new[] { CompanyId, Status }, IX_RecurringSchedule_Company_Status

Foreign keys:

- CompanyId → Company (Cascade, required)

### RefreshTokens

Entity `Api.Data.RefreshTokenSession`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AbsoluteExpiresAt | timestamp without time zone | no |  |
| Amr | text | no |  |
| Channel | character varying(32) | yes | generated, default "web" |
| ClientId | character varying(64) | no |  |
| CreatedAt | timestamp without time zone | yes |  |
| CreatedByIp | text | no |  |
| DeviceLabel | character varying(200) | no |  |
| ExpiresAt | timestamp without time zone | yes |  |
| FamilyId | text | yes |  |
| GraceReuseCount | integer | yes |  |
| MfaMethod | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReplacedByTokenHash | text | no |  |
| RevokedAt | timestamp without time zone | no |  |
| Scope | text | no |  |
| TokenHash | text | yes |  |
| TrustedDeviceId | integer | no |  |
| UserAgent | text | no |  |
| UserId | text | yes |  |

Primary key: Id.

Indexes:

- Channel
- FamilyId
- unique PublicId
- TokenHash
- UserId

### SalesDeliveryHeader

Entity `Core.Domain.Sales.SalesDeliveryHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CustomerId | integer | no |  |
| Date | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| No | text | no |  |
| PaymentTermId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Status | integer | no |  |

Primary key: Id.

Indexes:

- CustomerId
- GeneralLedgerHeaderId
- PaymentTermId
- unique PublicId

Foreign keys:

- CustomerId → Customer (default)
- GeneralLedgerHeaderId → GeneralLedgerHeader (default)
- PaymentTermId → PaymentTerm (default)

### SalesDeliveryLine

Entity `Core.Domain.Sales.SalesDeliveryLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Discount | decimal(18, 2) | yes |  |
| ItemId | integer | no |  |
| MeasurementId | integer | no |  |
| Price | decimal(18, 2) | yes |  |
| Quantity | decimal(18, 2) | yes |  |
| SalesDeliveryHeaderId | integer | yes |  |
| SalesInvoiceLineId | integer | no |  |

Primary key: Id.

Indexes:

- ItemId
- MeasurementId
- SalesDeliveryHeaderId
- SalesInvoiceLineId

Foreign keys:

- ItemId → Item (default)
- MeasurementId → Measurement (default)
- SalesDeliveryHeaderId → SalesDeliveryHeader (Cascade, required)
- SalesInvoiceLineId → SalesInvoiceLine (default)

### SalesInvoiceEmail

Entity `Core.Domain.Sales.SalesInvoiceEmail`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| BccEmail | character varying(320) | no |  |
| CompanyId | integer | yes |  |
| DispatchId | character varying(100) | no |  |
| FromEmail | character varying(320) | no |  |
| Kind | character varying(20) | yes |  |
| ProviderMessageId | character varying(100) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| SalesInvoiceHeaderId | integer | yes |  |
| SentAt | timestamp without time zone | yes |  |
| SentByEmail | character varying(320) | no |  |
| SentByUserId | character varying(450) | no |  |
| Subject | character varying(300) | yes |  |
| ToEmail | character varying(320) | yes |  |

Primary key: Id.

Indexes:

- unique DispatchId
- unique PublicId
- SalesInvoiceHeaderId
- CompanyId, SentAt

Foreign keys:

- SalesInvoiceHeaderId → SalesInvoiceHeader (Cascade, required)

### SalesInvoiceHeader

Entity `Core.Domain.Sales.SalesInvoiceHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| BillToJson | text | no |  |
| CompanyId | integer | yes |  |
| CreditedAmount | decimal(18, 4) | yes | generated, default 0m |
| CustomerId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| DueDate | timestamp without time zone | no |  |
| GeneralLedgerHeaderId | integer | no |  |
| No | text | no |  |
| Notes | text | no |  |
| Origin | integer | no |  |
| PaymentInstructions | text | no |  |
| PaymentTermId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReceivableAccountId | integer | no |  |
| ReferenceNo | text | no |  |
| SellerJson | text | no |  |
| ShippingHandlingCharge | decimal(18, 2) | yes |  |
| Status | integer | no |  |
| Version | bigint | yes | generated, default 0L |
| VoidGeneralLedgerHeaderId | integer | no |  |
| WrittenOffAmount | decimal(18, 4) | yes | generated, default 0m |

Primary key: Id.

Indexes:

- CustomerId
- GeneralLedgerHeaderId
- unique PublicId
- ReceivableAccountId
- VoidGeneralLedgerHeaderId
- unique CompanyId, No
- new[] { CompanyId, Origin }, IX_SalesInvoiceHeader_Company_Origin

Foreign keys:

- CustomerId → Customer (Cascade, required)
- GeneralLedgerHeaderId → GeneralLedgerHeader (default)
- ReceivableAccountId → Account (Restrict)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (default)

### SalesInvoiceLine

Entity `Core.Domain.Sales.SalesInvoiceLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Description | text | no |  |
| Discount | decimal(18, 2) | yes |  |
| InventoryControlJournalId | integer | no |  |
| ItemId | integer | yes |  |
| MeasurementId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Quantity | decimal(18, 2) | yes |  |
| SalesAccountId | integer | no |  |
| SalesInvoiceHeaderId | integer | yes |  |
| SalesOrderLineId | integer | no |  |
| TaxAmount | decimal(18, 2) | yes | generated, default 0m |
| TaxId | integer | no |  |

Primary key: Id.

Indexes:

- InventoryControlJournalId
- ItemId
- MeasurementId
- unique PublicId
- SalesAccountId
- SalesInvoiceHeaderId
- SalesOrderLineId
- TaxId

Foreign keys:

- InventoryControlJournalId → InventoryControlJournal (default)
- ItemId → Item (Cascade, required)
- MeasurementId → Measurement (Cascade, required)
- SalesAccountId → Account (Restrict)
- SalesInvoiceHeaderId → SalesInvoiceHeader (Cascade, required)
- SalesOrderLineId → SalesOrderLine (default)
- TaxId → Tax (Restrict)

### SalesOrderHeader

Entity `Core.Domain.Sales.SalesOrderHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CustomerId | integer | no |  |
| Date | timestamp without time zone | yes |  |
| No | text | no |  |
| PaymentTermId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReferenceNo | text | no |  |
| Status | integer | no |  |

Primary key: Id.

Indexes:

- CustomerId
- PaymentTermId
- unique PublicId

Foreign keys:

- CustomerId → Customer (default)
- PaymentTermId → PaymentTerm (default)

### SalesOrderLine

Entity `Core.Domain.Sales.SalesOrderLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Discount | decimal(18, 2) | yes |  |
| ItemId | integer | yes |  |
| MeasurementId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Quantity | decimal(18, 2) | yes |  |
| SalesOrderHeaderId | integer | yes |  |

Primary key: Id.

Indexes:

- ItemId
- MeasurementId
- unique PublicId
- SalesOrderHeaderId

Foreign keys:

- ItemId → Item (Cascade, required)
- MeasurementId → Measurement (Cascade, required)
- SalesOrderHeaderId → SalesOrderHeader (Cascade, required)

### SalesQuoteHeader

Entity `Core.Domain.Sales.SalesQuoteHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CustomerId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| No | text | no |  |
| PaymentTermId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReferenceNo | text | no |  |
| Status | integer | no |  |

Primary key: Id.

Indexes:

- CustomerId
- unique PublicId

Foreign keys:

- CustomerId → Customer (Cascade, required)

### SalesQuoteLine

Entity `Core.Domain.Sales.SalesQuoteLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Discount | decimal(18, 2) | yes |  |
| ItemId | integer | yes |  |
| MeasurementId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Quantity | decimal(18, 2) | yes |  |
| SalesQuoteHeaderId | integer | yes |  |

Primary key: Id.

Indexes:

- ItemId
- MeasurementId
- unique PublicId
- SalesQuoteHeaderId

Foreign keys:

- ItemId → Item (Cascade, required)
- MeasurementId → Measurement (Cascade, required)
- SalesQuoteHeaderId → SalesQuoteHeader (Cascade, required)

### SalesReceiptHeader

Entity `Core.Domain.Sales.SalesReceiptHeader`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountToDebitId | integer | no |  |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| CustomerId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| Memo | text | no |  |
| No | text | no |  |
| PaymentMethod | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReferenceNo | text | no |  |
| Status | integer | no |  |

Primary key: Id.

Indexes:

- AccountToDebitId
- CustomerId
- GeneralLedgerHeaderId
- unique PublicId

Foreign keys:

- AccountToDebitId → Account (default)
- CustomerId → Customer (Cascade, required)
- GeneralLedgerHeaderId → GeneralLedgerHeader (default)

### SalesReceiptLine

Entity `Core.Domain.Sales.SalesReceiptLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountToCreditId | integer | no |  |
| Amount | decimal(18, 2) | no |  |
| AmountPaid | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Discount | decimal(18, 2) | no |  |
| ItemId | integer | no |  |
| MeasurementId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Quantity | decimal(18, 2) | no |  |
| SalesInvoiceLineId | integer | no |  |
| SalesReceiptHeaderId | integer | yes |  |

Primary key: Id.

Indexes:

- AccountToCreditId
- ItemId
- MeasurementId
- unique PublicId
- SalesInvoiceLineId
- SalesReceiptHeaderId

Foreign keys:

- AccountToCreditId → Account (default)
- ItemId → Item (default)
- MeasurementId → Measurement (default)
- SalesInvoiceLineId → SalesInvoiceLine (default)
- SalesReceiptHeaderId → SalesReceiptHeader (Cascade, required)

### SecurityAuditEvents

Entity `Api.Data.SecurityAuditEvent`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | no |  |
| CorrelationId | character varying(128) | no |  |
| CreatedAt | timestamp without time zone | yes |  |
| EventType | text | yes |  |
| IpAddress | text | no |  |
| MetadataJson | text | no |  |
| Outcome | character varying(16) | no |  |
| UserAgent | text | no |  |
| UserId | text | no |  |

Primary key: Id.

Indexes:

- EventType
- CompanyId, CreatedAt
- EventType, CreatedAt
- UserId, CreatedAt

### SecurityGroup

Entity `Core.Domain.Security.SecurityGroup`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| DisplayName | text | no |  |
| Name | text | no |  |

Primary key: Id.

### SecurityPermission

Entity `Core.Domain.Security.SecurityPermission`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| DisplayName | text | no |  |
| Name | text | no |  |
| SecurityGroupId | integer | yes |  |

Primary key: Id.

Indexes:

- SecurityGroupId

Foreign keys:

- SecurityGroupId → SecurityGroup (Cascade, required)

### SecurityRole

Entity `Core.Domain.Security.SecurityRole`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| DisplayName | text | no |  |
| Name | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| SysAdmin | boolean | yes |  |
| System | boolean | yes |  |

Primary key: Id.

Indexes:

- unique PublicId

### SecurityRolePermission

Entity `Core.Domain.Security.SecurityRolePermission`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| SecurityPermissionId | integer | yes |  |
| SecurityRoleId | integer | yes |  |

Primary key: Id.

Indexes:

- SecurityPermissionId
- SecurityRoleId

Foreign keys:

- SecurityPermissionId → SecurityPermission (Cascade, required)
- SecurityRoleId → SecurityRole (Cascade, required)

### SecurityUserRole

Entity `Core.Domain.Security.SecurityUserRole`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| SecurityRoleId | integer | yes |  |
| UserId | integer | yes |  |

Primary key: Id.

Indexes:

- SecurityRoleId
- UserId

Foreign keys:

- SecurityRoleId → SecurityRole (Cascade, required)
- UserId → User (Cascade, required)

### SequenceNumber

Entity `Core.Domain.SequenceNumber`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Description | text | no |  |
| Format | character varying(40) | no |  |
| NextNumber | integer | yes |  |
| Prefix | text | no |  |
| SequenceNumberType | integer | yes |  |
| UsePrefix | boolean | yes |  |

Primary key: Id.

Indexes:

- unique CompanyId, SequenceNumberType

### SettlementApplication

Entity `Core.Domain.Financials.SettlementApplication`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 4) | yes |  |
| CompanyId | integer | yes |  |
| CreatedAtUtc | timestamp without time zone | yes |  |
| CreatedBy | character varying(128) | yes |  |
| CurrencyCode | character varying(12) | yes |  |
| CustomerCreditNoteId | integer | no |  |
| DestinationAccountId | integer | yes |  |
| DestinationType | integer | yes |  |
| EffectiveDate | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | yes |  |
| IsReversed | boolean | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseInvoiceHeaderId | integer | no |  |
| SalesInvoiceHeaderId | integer | no |  |
| SourceAccountId | integer | yes |  |
| SourceType | integer | yes |  |
| SupplierAdvanceId | integer | no |  |
| SupplierCreditNoteId | integer | no |  |
| Version | bigint | yes |  |

Primary key: Id.

Indexes:

- CustomerCreditNoteId
- GeneralLedgerHeaderId
- unique PublicId
- PurchaseInvoiceHeaderId
- SalesInvoiceHeaderId
- SupplierAdvanceId
- SupplierCreditNoteId
- CompanyId, PurchaseInvoiceHeaderId
- CompanyId, SalesInvoiceHeaderId

Foreign keys:

- CustomerCreditNoteId → CustomerCreditNote (Restrict)
- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict, required)
- PurchaseInvoiceHeaderId → PurchaseInvoiceHeader (Restrict)
- SalesInvoiceHeaderId → SalesInvoiceHeader (Restrict)
- SupplierAdvanceId → SupplierAdvance (Restrict)
- SupplierCreditNoteId → SupplierCreditNote (Restrict)

### SettlementApplicationReversal

Entity `Core.Domain.Financials.SettlementApplicationReversal`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| GeneralLedgerHeaderId | integer | yes |  |
| Reason | character varying(500) | yes |  |
| ReversalDate | timestamp without time zone | yes |  |
| ReversedAtUtc | timestamp without time zone | yes |  |
| ReversedBy | character varying(128) | yes |  |
| SettlementApplicationId | integer | yes |  |

Primary key: Id.

Indexes:

- GeneralLedgerHeaderId
- unique SettlementApplicationId

Foreign keys:

- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict, required)
- Core.Domain.Financials.SettlementApplicationReversal, SettlementApplicationId → SettlementApplication (Restrict, required)

### SettlementCommandReceipt

Entity `Core.Domain.Financials.SettlementCommandReceipt`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CreatedAtUtc | timestamp without time zone | yes |  |
| IdempotencyKey | character varying(128) | yes |  |
| OperationKey | character varying(128) | yes |  |
| PayloadHash | character varying(64) | yes |  |
| ResultEntityId | integer | yes |  |
| ResultEntityType | character varying(64) | yes |  |
| ResultJson | text | yes |  |

Primary key: Id.

Indexes:

- unique CompanyId, OperationKey, IdempotencyKey

### SupplierAdvance

Entity `Core.Domain.Purchases.SupplierAdvance`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 4) | yes |  |
| AppliedAmount | decimal(18, 4) | yes |  |
| BankAccountId | integer | yes |  |
| BankId | integer | yes |  |
| CompanyId | integer | yes |  |
| CurrencyCode | character varying(12) | yes |  |
| CurrencyPrecision | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| EvidenceReference | character varying(500) | no |  |
| GeneralLedgerHeaderId | integer | no |  |
| IsRefundable | boolean | yes |  |
| No | character varying(64) | no |  |
| PostedAtUtc | timestamp without time zone | no |  |
| PostedBy | character varying(128) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseOrderHeaderId | integer | no |  |
| Purpose | character varying(500) | yes |  |
| ReferenceNo | character varying(128) | no |  |
| RefundedAmount | decimal(18, 4) | yes |  |
| ReversalReason | character varying(500) | no |  |
| ReversedAtUtc | timestamp without time zone | no |  |
| ReversedBy | character varying(128) | no |  |
| ReviewedAtUtc | timestamp without time zone | no |  |
| ReviewedBy | character varying(128) | no |  |
| Status | integer | yes |  |
| SubmittedAtUtc | timestamp without time zone | no |  |
| SubmittedBy | character varying(128) | no |  |
| SupplierAdvanceAccountId | integer | yes |  |
| VendorId | integer | yes |  |
| Version | bigint | yes |  |
| VoidGeneralLedgerHeaderId | integer | no |  |

Primary key: Id.

Indexes:

- BankId
- GeneralLedgerHeaderId
- unique PublicId
- PurchaseOrderHeaderId
- VendorId
- VoidGeneralLedgerHeaderId
- unique CompanyId, No

Foreign keys:

- BankId → Bank (Restrict, required)
- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)
- PurchaseOrderHeaderId → PurchaseOrderHeader (Restrict)
- VendorId → Vendor (Restrict, required)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)

### SupplierCreditNote

Entity `Core.Domain.Purchases.SupplierCreditNote`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AppliedAmount | decimal(18, 4) | yes |  |
| BillFromJson | text | no |  |
| CompanyId | integer | yes |  |
| CurrencyCode | character varying(12) | yes |  |
| CurrencyPrecision | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| EffectiveDate | timestamp without time zone | yes |  |
| EvidenceReference | character varying(500) | no |  |
| GeneralLedgerHeaderId | integer | no |  |
| IsStandalone | boolean | yes |  |
| Kind | integer | yes |  |
| No | character varying(64) | no |  |
| PayableAccountId | integer | no |  |
| PostedAtUtc | timestamp without time zone | no |  |
| PostedBy | character varying(128) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Reason | character varying(500) | yes |  |
| RefundedAmount | decimal(18, 4) | yes |  |
| ReturnClearingAccountId | integer | no |  |
| ReversalReason | character varying(500) | no |  |
| ReversedAtUtc | timestamp without time zone | no |  |
| ReversedBy | character varying(128) | no |  |
| ReviewedAtUtc | timestamp without time zone | no |  |
| ReviewedBy | character varying(128) | no |  |
| SourcePurchaseInvoiceHeaderId | integer | no |  |
| Status | integer | yes |  |
| SubmittedAtUtc | timestamp without time zone | no |  |
| SubmittedBy | character varying(128) | no |  |
| Subtotal | decimal(18, 4) | yes |  |
| SupplierCreditAssetAccountId | integer | no |  |
| TaxAmount | decimal(18, 4) | yes |  |
| TotalAmount | decimal(18, 4) | yes |  |
| ValuationDifferenceAccountId | integer | no |  |
| VendorCreditNo | character varying(128) | yes |  |
| VendorId | integer | yes |  |
| Version | bigint | yes |  |
| VoidGeneralLedgerHeaderId | integer | no |  |

Primary key: Id.

Indexes:

- GeneralLedgerHeaderId
- PayableAccountId
- unique PublicId
- ReturnClearingAccountId
- SourcePurchaseInvoiceHeaderId
- SupplierCreditAssetAccountId
- ValuationDifferenceAccountId
- VendorId
- VoidGeneralLedgerHeaderId
- unique CompanyId, No

Foreign keys:

- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)
- PayableAccountId → Account (Restrict)
- ReturnClearingAccountId → Account (Restrict)
- SourcePurchaseInvoiceHeaderId → PurchaseInvoiceHeader (Restrict)
- SupplierCreditAssetAccountId → Account (Restrict)
- ValuationDifferenceAccountId → Account (Restrict)
- VendorId → Vendor (Restrict, required)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)

### SupplierCreditNoteLine

Entity `Core.Domain.Purchases.SupplierCreditNoteLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Description | character varying(500) | yes |  |
| ExpenseOrAssetAccountId | integer | no |  |
| ItemId | integer | no |  |
| MatchedReturnDispatchId | integer | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Quantity | decimal(18, 4) | yes |  |
| SourcePurchaseInvoiceLineId | integer | no |  |
| Subtotal | decimal(18, 4) | yes |  |
| SupplierCreditNoteId | integer | yes |  |
| TaxAccountId | integer | no |  |
| TaxAmount | decimal(18, 4) | yes |  |
| TaxId | integer | no |  |
| TaxRateSnapshot | decimal(18, 4) | yes |  |
| TaxRecoverableSnapshot | boolean | yes |  |
| TotalAmount | decimal(18, 4) | yes |  |
| UnitCost | decimal(18, 4) | yes |  |

Primary key: Id.

Indexes:

- ExpenseOrAssetAccountId
- ItemId
- MatchedReturnDispatchId
- unique PublicId
- SourcePurchaseInvoiceLineId
- SupplierCreditNoteId
- TaxAccountId
- TaxId

Foreign keys:

- ExpenseOrAssetAccountId → Account (Restrict)
- ItemId → Item (Restrict)
- MatchedReturnDispatchId → SupplierReturnDispatch (Restrict)
- SourcePurchaseInvoiceLineId → PurchaseInvoiceLine (Restrict)
- SupplierCreditNoteId → SupplierCreditNote (Cascade, required)
- TaxAccountId → Account (Restrict)
- TaxId → Tax (Restrict)

### SupplierReturnDispatch

Entity `Core.Domain.Purchases.SupplierReturnDispatch`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| ControlTransferDate | timestamp without time zone | no |  |
| DispatchDate | timestamp without time zone | yes |  |
| EvidenceReference | character varying(500) | no |  |
| GeneralLedgerHeaderId | integer | no |  |
| HasControlTransferred | boolean | yes |  |
| No | character varying(64) | no |  |
| PostedAtUtc | timestamp without time zone | no |  |
| PostedBy | character varying(128) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseInvoiceHeaderId | integer | no |  |
| PurchaseReceiptHeaderId | integer | no |  |
| Reason | character varying(500) | yes |  |
| ReturnClearingAccountId | integer | no |  |
| ReversalReason | character varying(500) | no |  |
| ReversedAtUtc | timestamp without time zone | no |  |
| ReversedBy | character varying(128) | no |  |
| Status | integer | yes |  |
| SupplierCreditNoteId | integer | no |  |
| VendorId | integer | yes |  |
| Version | bigint | yes |  |
| VoidGeneralLedgerHeaderId | integer | no |  |

Primary key: Id.

Indexes:

- GeneralLedgerHeaderId
- unique PublicId
- PurchaseInvoiceHeaderId
- PurchaseReceiptHeaderId
- ReturnClearingAccountId
- SupplierCreditNoteId
- VendorId
- VoidGeneralLedgerHeaderId
- unique CompanyId, No

Foreign keys:

- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)
- PurchaseInvoiceHeaderId → PurchaseInvoiceHeader (Restrict)
- PurchaseReceiptHeaderId → PurchaseReceiptHeader (Restrict)
- ReturnClearingAccountId → Account (Restrict)
- SupplierCreditNoteId → SupplierCreditNote (Restrict)
- VendorId → Vendor (Restrict, required)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)

### SupplierReturnDispatchLine

Entity `Core.Domain.Purchases.SupplierReturnDispatchLine`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CarryingUnitCost | decimal(18, 4) | yes |  |
| CompanyId | integer | yes |  |
| InventoryAccountId | integer | no |  |
| InventoryControlJournalId | integer | no |  |
| ItemId | integer | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseInvoiceLineId | integer | no |  |
| PurchaseReceiptLineId | integer | no |  |
| Quantity | decimal(18, 4) | yes |  |
| SupplierReturnDispatchId | integer | yes |  |
| TotalCarryingCost | decimal(18, 4) | yes |  |

Primary key: Id.

Indexes:

- InventoryAccountId
- InventoryControlJournalId
- ItemId
- unique PublicId
- PurchaseInvoiceLineId
- PurchaseReceiptLineId
- SupplierReturnDispatchId

Foreign keys:

- InventoryAccountId → Account (Restrict)
- InventoryControlJournalId → InventoryControlJournal (Restrict)
- ItemId → Item (Restrict, required)
- PurchaseInvoiceLineId → PurchaseInvoiceLine (Restrict)
- PurchaseReceiptLineId → PurchaseReceiptLine (Restrict)
- SupplierReturnDispatchId → SupplierReturnDispatch (Cascade, required)

### Tax

Entity `Core.Domain.TaxSystem.Tax`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| IsActive | boolean | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchasingAccountId | integer | no |  |
| Rate | decimal(18, 2) | yes |  |
| SalesAccountId | integer | no |  |
| TaxCode | character varying(16) | yes |  |
| TaxName | character varying(50) | yes |  |

Primary key: Id.

Indexes:

- unique PublicId
- PurchasingAccountId
- SalesAccountId

Foreign keys:

- PurchasingAccountId → Account (default)
- SalesAccountId → Account (default)

### TaxFiling

Entity `Core.Domain.TaxSystem.TaxFiling`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AmendmentReason | character varying(500) | no |  |
| AmendsFilingId | integer | no |  |
| Basis | integer | yes |  |
| CompanyId | integer | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| CreatedBy | character varying(256) | yes |  |
| FiledOn | date | yes |  |
| Frequency | integer | yes |  |
| InputTax | decimal(18,2) | yes |  |
| NetTax | decimal(18,2) | yes |  |
| Notes | character varying(1000) | no |  |
| OutputTax | decimal(18,2) | yes |  |
| PeriodEnd | date | yes |  |
| PeriodStart | date | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| Reference | character varying(100) | no |  |
| Sequence | integer | yes |  |
| SnapshotJson | text | yes |  |

Primary key: Id.

Indexes:

- AmendsFilingId
- unique PublicId
- unique CompanyId, PeriodStart, PeriodEnd, Sequence

Foreign keys:

- AmendsFilingId → TaxFiling (Restrict)

### TaxGroup

Entity `Core.Domain.TaxSystem.TaxGroup`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| Description | text | no |  |
| IsActive | boolean | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| TaxAppliedToShipping | boolean | yes |  |

Primary key: Id.

Indexes:

- unique PublicId

### TaxGroupTax

Entity `Core.Domain.TaxSystem.TaxGroupTax`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| TaxGroupId | integer | yes |  |
| TaxId | integer | yes |  |

Primary key: Id.

Indexes:

- TaxGroupId
- TaxId

Foreign keys:

- TaxGroupId → TaxGroup (Cascade, required)
- TaxId → Tax (Cascade, required)

### TrustedDevices

Entity `Api.Data.TrustedDevice`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CreatedAt | timestamp without time zone | yes |  |
| CreatedByIp | text | no |  |
| ExpiresAt | timestamp without time zone | yes |  |
| Label | text | no |  |
| LastSeenAt | timestamp without time zone | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| RevokedAt | timestamp without time zone | no |  |
| TokenHash | text | yes |  |
| UserAgent | text | no |  |
| UserId | text | yes |  |

Primary key: Id.

Indexes:

- unique PublicId
- TokenHash
- UserId

### User

Entity `Core.Domain.Security.User`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| EmailAddress | text | no |  |
| Firstname | text | no |  |
| Lastname | text | no |  |
| UserName | text | no |  |

Primary key: Id.

### UserRecoveryCodes

Entity `Api.Data.UserRecoveryCode`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CodeHash | text | yes |  |
| ConsumedAt | timestamp without time zone | no |  |
| CreatedAt | timestamp without time zone | yes |  |
| UserId | text | yes |  |

Primary key: Id.

Indexes:

- CodeHash
- UserId

### UserWebAuthnCredentials

Entity `Api.Data.UserWebAuthnCredential`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AaGuid | uuid | yes |  |
| CreatedAt | timestamp without time zone | yes |  |
| CredType | text | no |  |
| CredentialId | bytea | yes |  |
| LastUsedAt | timestamp without time zone | no |  |
| Nickname | text | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PublicKey | bytea | yes |  |
| SignatureCounter | bigint | yes |  |
| Transports | text | no |  |
| UserHandle | bytea | yes |  |
| UserId | text | yes |  |

Primary key: Id.

Indexes:

- unique CredentialId
- unique PublicId
- UserId

### Vendor

Entity `Core.Domain.Purchases.Vendor`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountsPayableAccountId | integer | no |  |
| ArchivedAt | timestamp without time zone | no |  |
| BillToContactId | integer | no |  |
| City | text | no |  |
| CompanyId | integer | yes |  |
| Country | text | no |  |
| DiscountPercentage | decimal(18, 2) | no |  |
| No | text | no |  |
| PartyId | integer | no |  |
| PaymentMethod | integer | no |  |
| PaymentTermId | integer | no |  |
| PostalCode | text | no |  |
| PrimaryContactId | integer | no |  |
| Province | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseAccountId | integer | no |  |
| PurchaseDiscountAccountId | integer | no |  |
| Street1 | text | no |  |
| Street2 | text | no |  |
| TaxGroupId | integer | no |  |

Primary key: Id.

Indexes:

- AccountsPayableAccountId
- BillToContactId
- PartyId
- PaymentTermId
- PrimaryContactId
- unique PublicId
- PurchaseAccountId
- PurchaseDiscountAccountId
- TaxGroupId
- unique CompanyId, No

Foreign keys:

- AccountsPayableAccountId → Account (default)
- BillToContactId → Contact (SetNull)
- PartyId → Party (default)
- PaymentTermId → PaymentTerm (default)
- PrimaryContactId → Contact (default)
- PurchaseAccountId → Account (default)
- PurchaseDiscountAccountId → Account (default)
- TaxGroupId → TaxGroup (default)

### VendorContact

Entity `Core.Domain.VendorContact`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| ContactId | integer | yes |  |
| VendorId | integer | yes |  |

Primary key: Id.

Indexes:

- ContactId
- VendorId

Foreign keys:

- ContactId → Contact (Cascade, required)
- VendorId → Vendor (Cascade, required)

### VendorPayment

Entity `Core.Domain.Purchases.VendorPayment`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AccountId | integer | no |  |
| Amount | decimal(18, 2) | yes |  |
| CompanyId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| GeneralLedgerHeaderId | integer | no |  |
| Memo | text | no |  |
| No | text | no |  |
| PaymentMethod | text | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| PurchaseInvoiceHeaderId | integer | no |  |
| ReferenceNo | text | no |  |
| VendorId | integer | yes |  |
| VoidGeneralLedgerHeaderId | integer | no |  |
| VoidReason | text | no |  |
| VoidedAt | timestamp without time zone | no |  |
| VoidedBy | text | no |  |

Primary key: Id.

Indexes:

- AccountId
- GeneralLedgerHeaderId
- unique PublicId
- PurchaseInvoiceHeaderId
- VendorId
- VoidGeneralLedgerHeaderId

Foreign keys:

- AccountId → Account (default)
- GeneralLedgerHeaderId → GeneralLedgerHeader (default)
- PurchaseInvoiceHeaderId → PurchaseInvoiceHeader (default)
- VendorId → Vendor (Cascade, required)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (default)

### WebAuthnChallenges

Entity `Api.Data.WebAuthnChallengeEntity`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CreatedAt | timestamp without time zone | yes |  |
| ExpiresAt | timestamp without time zone | yes |  |
| JsonPayload | text | yes |  |
| Purpose | character varying(50) | yes |  |
| UserId | character varying(450) | yes |  |

Primary key: Id.

Indexes:

- unique UserId, Purpose

### WorkspaceAccessRequest

Entity `Core.Domain.WorkspaceAccessRequest`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| AppliedAtUtc | timestamp without time zone | no |  |
| ApproverUserId | text | no |  |
| BoundApprovalId | text | no |  |
| CompanyId | integer | yes |  |
| CreatedAtUtc | timestamp without time zone | yes |  |
| DecidedAtUtc | timestamp without time zone | no |  |
| DecisionReason | text | no |  |
| ExpiresAtUtc | timestamp without time zone | yes |  |
| PolicyVersion | text | yes |  |
| Reason | text | no |  |
| RequestId | text | yes |  |
| RequestedRoleIdsJson | text | yes |  |
| RequesterUserId | text | yes |  |
| Status | integer | yes |  |
| TargetMemberId | integer | yes |  |
| TargetMembershipRevisionAtRequest | bigint | yes |  |
| TargetUserId | text | yes |  |

Primary key: Id.

Indexes:

- TargetMemberId
- unique CompanyId, RequestId
- CompanyId, Status

Foreign keys:

- CompanyId → Company (NoAction, required)
- TargetMemberId → CompanyMember (Cascade, required)

### WorkspaceApprovalRule

Entity `Core.Domain.WorkspaceApprovalRule`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| ConfiguredAtPolicyRevision | bigint | yes |  |
| ConfiguredAtUtc | timestamp without time zone | yes |  |
| ConfiguredByUserId | character varying(450) | no |  |
| OperationKey | character varying(128) | yes |  |
| PolicySchemaVersion | integer | yes | generated, default 1 |
| Provenance | integer | yes |  |
| ReviewerSecurityRoleId | integer | no |  |
| RuleKind | integer | yes |  |

Primary key: Id.

Indexes:

- ReviewerSecurityRoleId
- unique CompanyId, OperationKey

Foreign keys:

- CompanyId → Company (Cascade, required)
- ReviewerSecurityRoleId → SecurityRole (NoAction)

### WorkspaceLinks

Entity `Core.Domain.WorkspaceLink`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CreatedAtUtc | timestamp without time zone | yes |  |
| OwnerUserId | character varying(450) | yes |  |
| PersonalCompanyId | integer | yes |  |
| WorkCompanyId | integer | yes |  |

Primary key: Id.

Indexes:

- OwnerUserId
- PersonalCompanyId
- unique WorkCompanyId

Foreign keys:

- PersonalCompanyId → Company (NoAction, required)
- WorkCompanyId → Company (NoAction, required)

### WorkspaceOperatingSettings

Entity `Core.Domain.WorkspaceOperatingSettings`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CollaborationIntent | integer | yes |  |
| CollaborationState | integer | yes |  |
| CompanyId | integer | yes |  |
| ConfirmedOwnerMemberId | integer | no |  |
| EverTeamActivatedAtUtc | timestamp without time zone | no |  |
| InitializationSource | integer | yes |  |
| InitializedAtUtc | timestamp without time zone | no |  |
| InitializedByUserId | character varying(450) | no |  |
| LastConfirmedAtUtc | timestamp without time zone | no |  |
| LastConfirmedByUserId | character varying(450) | no |  |
| PolicyRevision | bigint | yes |  |
| PolicySchemaVersion | integer | yes | generated, default 1 |
| Purpose | integer | yes |  |

Primary key: Id.

Indexes:

- unique CompanyId
- ConfirmedOwnerMemberId

Foreign keys:

- CompanyId → Company (Cascade, required)
- ConfirmedOwnerMemberId → CompanyMember (NoAction)

### WorkspacePolicyCoordination

Entity `Core.Domain.WorkspacePolicyCoordination`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| CreatedAtUtc | timestamp without time zone | yes |  |
| LastAcquiredAtUtc | timestamp without time zone | no |  |

Primary key: Id.

Indexes:

- unique CompanyId

Foreign keys:

- CompanyId → Company (Cascade, required)

### WriteOffRecovery

Entity `Core.Domain.Sales.WriteOffRecovery`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Amount | decimal(18, 4) | yes |  |
| BadDebtRecoveryAccountId | integer | yes |  |
| BankAccountId | integer | yes |  |
| BankId | integer | yes |  |
| CompanyId | integer | yes |  |
| Date | timestamp without time zone | yes |  |
| EvidenceReference | character varying(500) | no |  |
| GeneralLedgerHeaderId | integer | no |  |
| No | character varying(64) | no |  |
| PostedAtUtc | timestamp without time zone | no |  |
| PostedBy | character varying(128) | no |  |
| PublicId | character varying(32) | yes | generated, default "" |
| ReceivableWriteOffId | integer | yes |  |
| ReferenceNo | character varying(128) | no |  |
| ReversalReason | character varying(500) | no |  |
| ReversedAtUtc | timestamp without time zone | no |  |
| ReversedBy | character varying(128) | no |  |
| Status | integer | yes |  |
| Version | bigint | yes |  |
| VoidGeneralLedgerHeaderId | integer | no |  |

Primary key: Id.

Indexes:

- BankId
- GeneralLedgerHeaderId
- unique PublicId
- ReceivableWriteOffId
- VoidGeneralLedgerHeaderId
- unique CompanyId, No

Foreign keys:

- BankId → Bank (Restrict, required)
- GeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)
- ReceivableWriteOffId → ReceivableWriteOff (Restrict, required)
- VoidGeneralLedgerHeaderId → GeneralLedgerHeader (Restrict)

### YearEndCloseEvidence

Entity `Core.Domain.Financials.YearEndCloseEvidence`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CompanyId | integer | yes |  |
| ContentDigest | character varying(64) | yes |  |
| Payload | text | yes |  |
| SchemaVersion | integer | yes |  |
| YearEndCloseRunId | integer | yes |  |

Primary key: Id.

Indexes:

- unique YearEndCloseRunId

### YearEndCloseRun

Entity `Core.Domain.Financials.YearEndCloseRun`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Actor | character varying(256) | yes |  |
| AttemptNo | integer | yes |  |
| BooksLockedThroughAfter | timestamp without time zone | no |  |
| BooksLockedThroughBefore | timestamp without time zone | no |  |
| ClosedAtUtc | timestamp without time zone | yes |  |
| ClosingGeneralLedgerHeaderId | integer | no |  |
| CompanyId | integer | yes |  |
| FinancialYearId | integer | yes |  |
| PolicyVersion | integer | yes |  |
| PreviewHash | character varying(64) | yes |  |
| PublicId | character varying(32) | yes | generated, default "" |
| RecordedAuthority | character varying(64) | yes |  |
| SourceRevision | bigint | yes |  |
| WarningExceptionReason | character varying(2000) | no |  |

Primary key: Id.

Indexes:

- unique PublicId
- unique CompanyId, FinancialYearId, AttemptNo

### YearEndCommandReceipt

Entity `Core.Domain.Financials.YearEndCommandReceipt`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| CommittedAtUtc | timestamp without time zone | yes |  |
| CompanyId | integer | yes |  |
| IdempotencyKey | character varying(80) | yes |  |
| Operation | character varying(64) | yes |  |
| RequestDigest | character varying(64) | yes |  |
| YearEndCloseRunId | integer | no |  |

Primary key: Id.

Indexes:

- unique CompanyId, Operation, IdempotencyKey

### YearEndIssuanceDeclaration

Entity `Core.Domain.Financials.YearEndIssuanceDeclaration`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Actor | character varying(256) | yes |  |
| CompanyId | integer | yes |  |
| DeclaredAtUtc | timestamp without time zone | yes |  |
| ExternalDate | timestamp without time zone | no |  |
| ExternalReference | character varying(128) | no |  |
| FinancialYearId | integer | yes |  |
| Reason | character varying(2000) | no |  |
| Status | character varying(32) | yes |  |
| YearEndCloseRunId | integer | no |  |

Primary key: Id.

Indexes:

- CompanyId, FinancialYearId, Id

### YearEndLifecycleEvent

Entity `Core.Domain.Financials.YearEndLifecycleEvent`.

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| Id | integer | yes | identity |
| Actor | character varying(256) | yes |  |
| BooksLockedThroughAfter | timestamp without time zone | no |  |
| BooksLockedThroughBefore | timestamp without time zone | no |  |
| CompanyId | integer | yes |  |
| EventType | character varying(32) | yes |  |
| FinancialYearId | integer | yes |  |
| OccurredAtUtc | timestamp without time zone | yes |  |
| Reason | character varying(2000) | no |  |
| ReversalGeneralLedgerHeaderId | integer | no |  |
| YearEndCloseRunId | integer | no |  |

Primary key: Id.

Indexes:

- CompanyId, FinancialYearId, Id
