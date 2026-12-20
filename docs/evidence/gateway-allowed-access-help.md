# CLI evidence: gateway allowed-access help screens

Captured 2026-12-20 with the Akeyless CLI Version: 1.158.0.e37780c. Local `--help` output only: no credentials, no call to any account or gateway.

Status: found in the CLI `--help`. Also documented on docs.akeyless.io (see "Website docs" at the end).

## `akeyless gateway-create-allowed-access --help`
```
Creates Allowed Access

Options:

  -n, --name                                 *Allowed access name
      --description                           Allowed access description
      --access-id                            *The access id to be attached to this allowed access
  -s, --sub-claims                            key/val of sub claims, e.g group=admins,developers
  -p, --permissions                           Comma-seperated list of permissions for this allowed access. Available permissions: [defaults,classic_keys,automatic_migration,ldap_auth,kerberos_auth,dynamic_secret,k8s_auth,log_forwarding,zero_knowledge_encryption,rotated_secret,caching,event_forwarding,admin,kmip,general,sra_config,hsm,acme,scep,sdr,rotate_secret_value]
  -c, --case-sensitive[=true]                 Treat sub claims as case-sensitive
  -u, --gateway-url[=http://localhost:8000]   Gateway URL (Configuration Management port)
      --profile, --token                      Use a specific profile (located at $HOME/.akeyless/profiles) or a temp access token
      --uid-token                             The universal identity token, Required only for universal_identity authentication
  -h, --help                                  display help information
      --json[=false]                          Set output format to JSON
      --jq-expression                         JQ expression to filter result output
      --no-creds-cleanup[=false]              Do not clean local temporary expired creds
```

## `akeyless gateway-get-allowed-access --help`
```
Get Allowed Access

Options:

  -n, --name                                 *Allowed access name
  -u, --gateway-url[=http://localhost:8000]   Gateway URL (Configuration Management port)
      --profile, --token                      Use a specific profile (located at $HOME/.akeyless/profiles) or a temp access token
      --uid-token                             The universal identity token, Required only for universal_identity authentication
  -h, --help                                  display help information
      --json[=false]                          Set output format to JSON
      --jq-expression                         JQ expression to filter result output
      --no-creds-cleanup[=false]              Do not clean local temporary expired creds
```

## `akeyless gateway-update-allowed-access --help`
```
Update Allowed Access

Options:

      --new-name                              New allowed access name
  -n, --name                                 *Allowed access name
      --description                           Allowed access description
      --access-id                            *The access id to be attached to this allowed access
  -s, --sub-claims                            key/val of sub claims, e.g group=admins,developers
  -p, --permissions                           Comma-seperated list of permissions for this allowed access. Available permissions: [defaults,classic_keys,automatic_migration,ldap_auth,kerberos_auth,dynamic_secret,k8s_auth,log_forwarding,zero_knowledge_encryption,rotated_secret,caching,event_forwarding,admin,kmip,general,sra_config,hsm,acme,scep,sdr,rotate_secret_value]
  -c, --case-sensitive[=true]                 Treat sub claims as case-sensitive
  -u, --gateway-url[=http://localhost:8000]   Gateway URL (Configuration Management port)
      --profile, --token                      Use a specific profile (located at $HOME/.akeyless/profiles) or a temp access token
      --uid-token                             The universal identity token, Required only for universal_identity authentication
  -h, --help                                  display help information
      --json[=false]                          Set output format to JSON
      --jq-expression                         JQ expression to filter result output
      --no-creds-cleanup[=false]              Do not clean local temporary expired creds
```

## `akeyless gateway-delete-allowed-access --help`
```
Delete Allowed Access

Options:

  -n, --name                                 *Allowed access name
  -u, --gateway-url[=http://localhost:8000]   Gateway URL (Configuration Management port)
      --profile, --token                      Use a specific profile (located at $HOME/.akeyless/profiles) or a temp access token
      --uid-token                             The universal identity token, Required only for universal_identity authentication
  -h, --help                                  display help information
      --json[=false]                          Set output format to JSON
      --jq-expression                         JQ expression to filter result output
      --no-creds-cleanup[=false]              Do not clean local temporary expired creds
```

## Website docs (read 2026-12-20)
- https://docs.akeyless.io/docs/cli-reference-gateway : lists the four commands; create is described as "Add users that will have permission to manage the Gateway".
- https://docs.akeyless.io/docs/gateway-access-permissions : allowed access is permission-based (`allowedAccessPermissions`); `access_id: "*"` applies to any access id; the example "Default read-only" entry uses `defaults` and `general`.
- https://docs.akeyless.io/docs/gateway-access-permissions-reference : full permission list. It includes `targets` ("Run target-related operations through the Gateway"), which the CLI 1.158.0 help does NOT list. It says `general` and `defaults` are treated as a compatible pair (configuring one includes the other). It does not say which permission a Dynamic Secret create/fetch needs, and says item operations need both the Gateway permission and an RBAC permission on the item path.
- The error `NotAllowedForThisGateway` appears on none of these pages. TODO: verify - not found in docs.akeyless.io.
