# CLI evidence: help screens (for the presentation)

Captured 2026-12-20 with the Akeyless CLI Version: 1.158.0.e37780c. Help output only: no keys, no secret values.

## `akeyless -h`
```
The  Akeyless  Command  Line  Interface is a unified tool for managing your account and using the encryption keys

Usage: akeyless [options] <command> [parameters]
To view help menu, please run:

  akeyless -h, --help
  akeyless <command> -h, --help


Options:

  -v, --version                    Display the version of Akeyless CLI
  -h, --help                       display help information
      --json[=false]               Set output format to JSON
      --jq-expression              JQ expression to filter result output
      --no-creds-cleanup[=false]   Do not clean local temporary expired creds

Commands:

  account-custom-field                             Commands to interact with custom fields
  add-gw-access-id                                 Adds Sub Admins to the list of who can access Gateway
  agent                                            Manage the Akeyless Agent
  ai-connector                                     Manage the AI connectors agents may reach through Agentic Runtime Authority
  assoc-role-am                                    Create an association between role and auth method
  assoc-target-item                                Create an association between target and item
  auth                                             Authenticate to the service and returns a token to be used as a profile to execute the CLI without the need for re-authentication
  auth-method                                      Commands to interact with an Auth Method
  certificate-discovery                            Start a certificate discovery
  cloud-kms-export-data                            Export the KMS Cloud Manager key list (classic keys with a cloud target) to a local JSON or CSV file
  configure                                        Configure client profile.
  connect                                          Perform secure remote access
  create-certificate                               Creates a new certificate item
  create-classic-key                               Creates a new Classic Key
  create-dfc-key                                   Creates a new DFC key
  create-esm                                       Creates a new External Secrets Manager. [Deprecated: Use command create-usc]
  create-group                                     Creates a new group
  create-key                                       Creates a new key. [Deprecated: Use command create-dfc-key]
  create-mcp-secret                                Create an MCP secret with an authentication configuration
  create-oidc-app                                  Creates a new oidc application
  create-pki-cert-issuer                           Creates a new PKI certificate issuer
  create-role                                      Creates a new role
  create-secret                                    Creates a new static secret item
  create-ssh-cert-issuer                           Creates a new SSH certificate issuer
  create-tokenizer                                 Creates a new tokenizer
  create-usc                                       Creates a new Universal Secrets Connector
  deactivate-acme-account                          Deactivate \ Delete an acme external account
  decrypt                                          Decrypts ciphertext into plaintext by using an AES key
  decrypt-batch                                    Decrypts a batch of ciphertext using AES classic keys
  decrypt-file                                     Decrypts a file by using an AES/PGP RSA key
  decrypt-gpg                                      Decrypts the given GPG message using an RSA key
  decrypt-pkcs1                                    Decrypts a plaintext using RSA and the padding scheme from PKCS#1 v1.5
  delete-assoc                                     Delete an association between role and auth method
  delete-assoc-target-item                         Delete an association between target and item
  delete-auth-methods                              Delete multiple auth methods from a given path
  delete-gateway-cluster                           Delete gateway cluster
  delete-group                                     Deletes a group
  delete-gw-access-id                              Deletes Sub Admins from the list of who can access Gateway
  delete-item                                      Delete an item or an item version
  delete-items                                     Delete multiple items from a given path
  delete-personal-folder                           Delete personal folder
  delete-role                                      Delete a role
  delete-role-rule                                 Delete a rule from a role
  delete-roles                                     Delete multiple roles from a given path
  delete-targets                                   Delete multiple targets from a given path
  derive-key                                       Perform a key derivation on a static secret
  describe-item                                    Get the item details
  describe-permissions                             See which authentication methods have access to a particular object
  describe-role-am-assoc                           Describe role association details
  describe-sub-claims                              Get the sub-claims associated with the provided token or authentication profile
  detokenize                                       Decrypts text with a tokenizer
  dynamic-secret                                   Commands to interact with a Dynamic Secret
  encrypt                                          Encrypts plaintext into ciphertext by using an AES key
  encrypt-batch                                    Encrypts a batch of plaintext using AES classic keys
  encrypt-file                                     Encrypts a file by using an AES/PGP RSA key
  encrypt-gpg                                      Encrypts the given message with GPG using an RSA key
  encrypt-pkcs1                                    Encrypts the given message with RSA and the padding scheme from PKCS#1 v1.5
  esm                                              Commands to interact with an External Secrets Manager. [Deprecated: Use command usc]
  event-forwarder                                  Commands to interact with an Event Forwarder
  export-classic-key                               Returns the Classic Key material
  file                                             Transfers files to or from a remote target through SRA
  file-item                                        Commands to interact with file items
  folder                                           Commands to interact with a Folder
  gateway                                          Commands to interact with gateway configuration
  gateway-create-allowed-access                    Creates Allowed Access
  gateway-create-k8s-auth-config                   Creates K8S Auth config
  gateway-create-migration                         Create migration
  gateway-delete-allowed-access                    Delete Allowed Access
  gateway-delete-k8s-auth-config                   Deletes K8S Auth config
  gateway-delete-migration                         Delete migration
  gateway-download-customer-fragments              Download gateway customer fragments
  gateway-get-allowed-access                       Get Allowed Access
  gateway-get-config                               Get gateway configuration details
  gateway-get-k8s-auth-config                      Gets K8S Auth config
  gateway-get-ldap-auth-config                     Gets Ldap Auth config
  gateway-get-migration                            Get migrations
  gateway-list-migration                           List migrations
  gateway-migration-status                         Get migration Status
  gateway-rotate-secret                            Trigger a rotate operation for a Rotated Secret. (aliases rotate-secret)
  gateway-sync-migration                           Sync migration
  gateway-update-allowed-access                    Update Allowed Access
  gateway-update-item                              Updates gateway item
  gateway-update-k8s-auth-config                   Updates K8S Auth config
  gateway-update-ldap-auth-config                  Updates Ldap Auth config
  gateway-update-migration                         Update migration
  gateway-update-tls-cert                          Updates Gateway TLS certificate
  gen-customer-fragment                            Generate customer fragment
  generate-acme-eab                                Generates an external account binding for a cert issuer
  generate-ca                                      Creates a new PKI CA and Intermediate issuers
  generate-csr                                     Generate a new CSR
  generate-intermediate-ca                         Creates an intermediate CA under an existing parent PKI issuer
  get-account-settings                             Get account settings
  get-analytics-data                               Get analytics data
  get-cert-challenge                               Gets a challenge for Certificate Authentication
  get-certificate-value                            Get certificate value
  get-cloud-identity                               Get Cloud Identity Token (relevant only for access-type=azure_ad,aws_iam,alicloud,gcp)
  get-default-profile                              Display current default profile information
  get-group                                        Returns a group's info
  get-kube-exec-creds                              Get credentials for authentication with Kubernetes cluster based on a PKI Cert Issuer
  get-pki-certificate                              Generates PKI certificate
  get-role                                         Get role details
  get-rsa-public                                   Obtain the public key from a specific RSA private key
  get-scim-status                                  Returns the SCIM provisioning status of a SAML or OIDC auth method
  get-secret-value                                 Get static secret value
  get-ssh-certificate                              Generates SSH certificate
  get-tags                                         Get tags
  hmac                                             Generates a hash-based message authentication code (HMAC) for a message, using an HMAC algorithm
  import-passwords                                 Import passwords from CSV file
  kmip-client-delete-rule                          Delete an RBAC rule from a client
  kmip-client-set-rule                             Add a new RBAC rule to a client.
  kmip-client-update                               Update KMIP client configuration
  kmip-create-client                               Create a new KMIP client
  kmip-delete-client                               Delete a KMIP client
  kmip-describe-client                             Show KMIP client details
  kmip-describe-server                             Show KMIP environment details
  kmip-get-ca-bundle                               Get KMIP trusted CA bundle
  kmip-list-cas                                    List KMIP CAs
  kmip-list-clients                                Show existing KMIP clients
  kmip-renew-client-certificate                    Renew KMIP client certificate(aliases kmip-renew-client)
  kmip-renew-server-certificate                    Renew KMIP server certificate
  kmip-rotate-ca                                   Rotate KMIP CA (keep old CA trusted; server cert unchanged until renew)
  kmip-server-delete                               Delete the kmip server (allowed only if it has no clients nor associated items)
  kmip-server-move                                 Move the root location of the kmip server and all associated items to a new root location
  kmip-server-setup                                Create a new KMIP environment
  kmip-server-update                               Update KMIP server configuration
  kmip-set-server-state                            Set the server state to enabled/disabled
  kmip-sunset-ca                                   Sunset a trusted KMIP CA
  kubeconfig-generate                              Unified Kubeconfig for Kubernetes Dynamic Secrets
  list-acme-accounts                               Lists acme external accounts for a cert issuer
  list-gateways                                    List of all Gateways in the account
  list-groups                                      Lists groups
  list-items                                       List items
  list-roles                                       List of all roles in the account
  list-shared-items                                List shared items
  list-sra-bastions                                List of all SRA Bastions in the account
  lock-item                                        Lock a static secret item
  lock-target                                      Lock a target
  move-objects                                     Move/Rename objects
  policy                                           Commands to manage account policies
  provision-certificate                            Provision a certificate content to a target
  refresh-key                                      Refresh a key
  renew-certificate                                Renew a PKI certificate
  request-access                                   Request for access
  reset-access-key                                 Reset an access key
  reverse-rbac                                     See which authentication methods have access to a particular object
  revoke-certificate                               Revokes a certificate and adds it to the issuer CRL
  revoke-creds                                     This command will permanently revoke the credentials associated with the provided token or profile.
  rewrap-customer-fragment                         Re-wrap an encrypt-mode customer fragment with a new HSM KEK
  rollback-secret                                  Rollback secret to older version
  rotate                                           Rotate the UID token now(aliases uid-auto-rotate-rotate)
  rotate-key                                       Rotates an existing key, by creating a new version of the key.
  rotate-oidc-client-secret                        Rotates an OIDC client secret
  rotated-secret                                   Commands to interact with a Rotated Secret
  set-default-profile                              Set the default profile for CLI commands.
  set-item-state                                   Set an item's state (Enabled, Disabled)
  set-role-rule                                    Set a rule to a role
  share-item                                       Sharing item operation [start sharing / stop sharing / sharing describe]
  sign-ecdsa                                       Calculates the signature of a given message using ECDSA and a sha hash algorithm matching the key size
  sign-gpg                                         Calculates the signature of a message using GPG from an RSA key
  sign-pkcs1                                       Calculates the signature of hashed using RSASSA-PKCS1-V1_5-SIGN from RSA PKCS#1 v1.5
  sign-rsassa-pss                                  Calculates the signature of a given message using rsassa-pss
  static-secret-delete-sync                        Delete static secret sync
  static-secret-sync                               Sync static secret
  target                                           Commands to interact with a Target
  tokenize                                         Encrypts text with a tokenizer
  uid-auto-rotate                                  Manage automated UID token rotation
  uid-create-child-token                           Create a new child token using Akeyless Universal Identity
  uid-generate-token                               Generate a new token using Akeyless Universal Identity
  uid-list-children                                List the token children ids of Akeyless Universal Identity
  uid-revoke-token                                 Revoke token using Akeyless Universal Identity
  uid-rotate-token                                 Rotate Akeyless Universal Identity token(aliases rotate-token,uid-send-manual-rotate-ack)
  unconfigure                                      Remove Configuration of client profile.
  unlock-item                                      Unlock a static secret item
  unlock-target                                    Unlock a target
  unwrap-token                                     Unwrap token
  update                                           Update to the latest AKEYLESS CLI version
  update-account-settings                          Update account settings. The operation is allowed only for admin user
  update-assoc                                     Update the sub-claims of an association between role and auth method
  update-certificate-value                         Updates a certificate item
  update-classic-key-certificate                   Update the certificate for a classic key
  update-group                                     Updates a group
  update-item                                      Update item name and metadata
  update-mcp-secret                                Update an MCP secret's authentication configuration
  update-oidc-app                                  Updates an oidc application
  update-pki-cert-issuer                           Updates a new PKI certificate issuer
  update-role                                      Update role details
  update-rotation-settings                         Updates rotation settings of an existing key.
  update-secret-val                                Update static secret value
  update-ssh-cert-issuer                           Updates a new SSH certificate issuer
  update-target                                    Update target
  upload-pkcs12                                    Upload a PKCS#12 key and certificates
  upload-rsa                                       Upload RSA key
  usc                                              Commands to interact with a Universal Secrets Connector
  validate-certificate-challenge                   Validates HTTP-01 challenge and finalizes certificate issuance (Phase 2)
  validate-token                                   Checks the provided token's validity and its TTL
  verify-ecdsa                                     Verifies an ECDSA signature using a sha hash algorithm matching the key size
  verify-gpg                                       Verifies an GPG based on RSA signature
  verify-pkcs1                                     Verifies an RSA PKCS#1 v1.5 signature
  verify-rsassa-pss                                Verifies an rsassa-pss signature
```

## `akeyless get-secret-value -h`
```
Get static secret value

Options:

  -n, --name                      *Secret name
      --version                    Secret version, if negative value N is provided (--version=-N) the last N versions will return (maximum 20)
      --ignore-cache[=false]       Retrieve the Secret value without checking the Gateway's cache [true/false]. This flag is only relevant when using the RestAPI
      --accessibility[=regular]    In case of an item in a user's personal folder [regular/personal]
      --profile, --token           Use a specific profile (located at $HOME/.akeyless/profiles) or a temp access token
      --uid-token                  The universal identity token, Required only for universal_identity authentication
  -h, --help                       display help information
      --json[=false]               Set output format to JSON
      --jq-expression              JQ expression to filter result output
      --no-creds-cleanup[=false]   Do not clean local temporary expired creds
```

## `akeyless target create db -h`
```
Creates a new db target

Options:

  -k, --key                                    Key name. The key will be used to encrypt the target secret value. If key name is not specified, the account default protection key is used
  -n, --name                                  *Target name
  -t, --db-type                               *Database type: mysql/mssql/hanadb/postgres/mongodb/snowflake/oracle/cassandra/redshift/redis
      --user-name                              Database user name
      --host                                   Database host
      --pwd                                    Database password
      --port                                   Database port
      --db-name                                Database name
      --snowflake-api-private-key              RSA Private key (base64 encoded)
      --snowflake-api-private-key-file-name    The path to the file containing the private key
      --snowflake-api-private-key-passphrase   The Private key passphrase
      --db-server-certificates                 Set of root certificate authorities in base64 encoding used by clients to verify server certificates
      --db-server-name                         Server name is used to verify the hostname on the returned certificates unless InsecureSkipVerify is provided. It is also included in the client's handshake to support virtual hosting unless it is an IP address
      --skip-server-name-validation            Skip server name verification while still validating the certificate chain
      --azure-client-id                        Azure client id (relevant for "cloud-service-provider" only)
      --azure-tenant-id                        Azure tenant id (relevant for "cloud-service-provider" only)
      --azure-client-secret                    Azure client secret (relevant for "cloud-service-provider" only)
      --cloud-service-provider                 Cloud service provider (currently only supports Azure)
      --connection-type[=credentials]          Type of connection to mssql database [credentials/cloud-identity/wallet/parent-target]
      --parent-target-name                     Name of the parent target, relevant only when connection-type is parent-target
      --ssl[=false]                            Enable/Disable SSL [true/false]
      --ssl-certificate                        SSL CA certificate in base64 encoding generated from a trusted Certificate Authority (CA)
      --enable-mtls[=false]                    Enable/Disable mTLS [true/false]. SSL is required when enable-mtls=true
      --client-certificate                     client certificate (relevant only if --enable-mtls=true)
      --client-private-key                     client private key (relevant only if --enable-mtls=true)
      --client-key-passphrase                  Key-passphrase, (relevant only if --enable-mtls=true)
      --snowflake-account                      Snowflake account name
      --oracle-service-name                    Oracle db service name
      --oracle-wallet-login-type               Oracle Wallet login type (password/mtls)
      --oracle-wallet-path                     Path to Oracle wallet (where cwallet.sso and ewallet.p12 reside)
      --oracle-wallet-sso-file-data            Oracle wallet sso file data in base64
      --oracle-wallet-p12-file-data            Oracle wallet p12 file data in base64
      --oracle-standby-host                    Standby DB host. Setting it turns on Primary + Standby mode. On update, the standby flags replace the stored standby
      --oracle-standby-port                    Standby DB port (default: the primary port). Requires --oracle-standby-host
      --oracle-standby-service                 Standby service name (default: --oracle-service-name). Requires --oracle-standby-host
      --oracle-failover-timeout                Connection timeout per host in seconds, 1-60 (default 3). Requires --oracle-standby-host
      --oracle-standby-remove[=false]          Remove the standby and return the target to Single Host mode (update only)
      --mongodb-atlas                          Flag, set database type to "mongodb" and the flag to "true" to create Mongo Atlas target
      --mongodb-default-auth-db                MongoDB server default authentication database
      --mongodb-uri-options                    MongoDB server URI options (e.g. replicaSet=mySet&authSource=authDB)
      --mongodb-atlas-project-id               MongoDB Atlas project ID
      --mongodb-atlas-api-public-key           MongoDB Atlas public key
      --mongodb-atlas-api-private-key          MongoDB Atlas private key
      --cluster-mode                           Flag, if set, define this target as cluster mode. relevant for MsSQL targets.
      --comment                                [Deprecated: Use description instead]
      --description                            Description of the object
      --max-versions                           Set the maximum number of versions, limited by the account settings defaults.
      --lock-on-read                           Lock this secret or target after each successful value read [true/false]
      --rotate-on-unlock                       Rotate this secret or associated credentials after it is unlocked [true/false]
      --lock-ttl                               Lock TTL in minutes for lock-on-read (default 60)
      --delete-protection                      Protection from accidental deletion of this object, [true/false]
      --profile, --token                       Use a specific profile (located at $HOME/.akeyless/profiles) or a temp access token
      --uid-token                              The universal identity token, Required only for universal_identity authentication
  -h, --help                                   display help information
      --json[=false]                           Set output format to JSON
      --jq-expression                          JQ expression to filter result output
      --no-creds-cleanup[=false]               Do not clean local temporary expired creds
```

## `akeyless dynamic-secret create postgresql -h`
```
Creates PostgreSQL dynamic secret

Options:

      --skip-dry-run                                                                                                                                                                                                                         If set, dry-run will be skipped [true/false]
  -n, --name                                                                                                                                                                                                                                *Dynamic secret name
      --target-name                                                                                                                                                                                                                          Name of existing target to use in producer creation
      --postgresql-statements[=CREATE USER "{{name}}" WITH PASSWORD '{{password}}';GRANT SELECT ON ALL TABLES IN SCHEMA public TO "{{name}}";GRANT CONNECT ON DATABASE postgres TO "{{name}}";GRANT USAGE ON SCHEMA public TO "{{name}}";]   PostgreSQL Creation Statements
      --postgresql-revoke-statement[=REASSIGN OWNED BY "{{name}}" TO {{userHost}}; DROP OWNED BY "{{name}}"; select pg_terminate_backend(pid) from pg_stat_activity where usename = '{{name}}'; DROP USER "{{name}}";]                       PostgreSQL Revocation Statement
      --enc-key-name                                                                                                                                                                                                                         Encrypt producer with following key
      --user-ttl[=60m]                                                                                                                                                                                                                       User TTL
      --custom-username-template                                                                                                                                                                                                             Customize how temporary usernames are generated using go template
  -u, --gateway-url[=http://localhost:8000]                                                                                                                                                                                                  Gateway URL (Configuration Management port)
  -t, --tag                                                                                                                                                                                                                                  Add tags attached to this object. To specify multiple tags use argument multiple times: --tag Tag1 -t Tag2
      --item-custom-fields                                                                                                                                                                                                                   Additional custom fields to associate with the item, to specify multiple fields repeat the argument: --item-custom-fields fieldName1=value1 --item-custom-fields fieldName2=value2
      --password-length                                                                                                                                                                                                                      The length of the password to be generated
      --password-policy-contains-capital-letters                                                                                                                                                                                             Specifies whether the generated temporary password must contain at least one uppercase character from the ISO basic Latin alphabet (A to Z). [true/false]
      --password-policy-contains-lower-letters                                                                                                                                                                                               Specifies whether the generated temporary password must contain at least one lowercase character from the ISO basic Latin alphabet (a to z). [true/false]
      --password-policy-contains-numbers                                                                                                                                                                                                     Specifies whether the generated temporary password must contain at least one numeric character (0 to 9). [true/false]
      --password-policy-contains-special-characters                                                                                                                                                                                          Specifies whether the generated temporary password must contain at least one non-alphanumeric character, for example: ! @ # $. [true/false]
      --secure-access-enable                                                                                                                                                                                                                 Enable/Disable secure remote access, [true/false]
      --secure-access-certificate-issuer                                                                                                                                                                                                     Path to the SSH Certificate Issuer for your Akeyless Secure Access
      --secure-access-host                                                                                                                                                                                                                   Target DB servers for connections. For multiple values repeat this flag. (In case of Linked Target association, host(s) will inherit Linked Target hosts)
      --secure-access-db-name                                                                                                                                                                                                                The DB name (relevant only for DB)
      --secure-access-db-schema                                                                                                                                                                                                              The DB schema
      --secure-access-web[=false]                                                                                                                                                                                                            Enable Web Secure Remote Access
      --secure-access-delay                                                                                                                                                                                                                  The delay duration, in seconds, to wait after generating just-in-time credentials. Accepted range: 0-120 seconds
      --description                                                                                                                                                                                                                          Description of the object
      --delete-protection                                                                                                                                                                                                                    Protection from accidental deletion of this object, [true/false]
      --profile, --token                                                                                                                                                                                                                     Use a specific profile (located at $HOME/.akeyless/profiles) or a temp access token
      --uid-token                                                                                                                                                                                                                            The universal identity token, Required only for universal_identity authentication
  -h, --help                                                                                                                                                                                                                                 display help information
      --json[=false]                                                                                                                                                                                                                         Set output format to JSON
      --jq-expression                                                                                                                                                                                                                        JQ expression to filter result output
      --no-creds-cleanup[=false]                                                                                                                                                                                                             Do not clean local temporary expired creds
```

## `akeyless dynamic-secret get-value -h`
```
Get dynamic secret value

Options:

  -n, --name                      *Dynamic secret name
      --host                       Host
      --target                     Target Name
      --args                       Optional arguments as key=value pairs or JSON strings, e.g - "--args=csr=base64_encoded_csr --args=common_name=bar" or --args='{"csr":"base64_encoded_csr"}. It is possible to combine both formats.' [role_arn,username,csr,common_name]
      --dbname                     Override DB name (when allowed by the dynamic secret. only relevant for MSSQL)
      --timeout[=15]               timeout in seconds
      --profile, --token           Use a specific profile (located at $HOME/.akeyless/profiles) or a temp access token
      --uid-token                  The universal identity token, Required only for universal_identity authentication
  -h, --help                       display help information
      --json[=false]               Set output format to JSON
      --jq-expression              JQ expression to filter result output
      --no-creds-cleanup[=false]   Do not clean local temporary expired creds
```

## Real error: 401 when creating a Target (IDs redacted)
```
failed to create target: ... Status 401 Unauthorized, Error: UnauthorizedAccess.
Message: account id: acc-<redacted>, access id: p-<redacted>. unauthorized access for access id p-<redacted>.
Cause: the Access Role only had Read + List on Items (no Targets rule, no Create).
```
