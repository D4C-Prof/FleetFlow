# Securing the API Gateway with Keycloak

Every request going through the Gateway (port 9000) requires a token.

| Request | Required role |
|---|---|
| GET | `user` or `admin` |
| POST, PUT, PATCH, DELETE | `admin` |

No token: **401**. Insufficient role: **403**. `/eureka/**` stays open.

## 1. Start Keycloak (port 8180)

Download the "Server" ZIP from https://www.keycloak.org/downloads, then in the `bin` folder run:

```
.\kc.bat start-dev --http-port=8180
```

Open http://localhost:8180 and create the administrator account.

## 2. Configure it (only once)

1. **Manage realms → Create realm**: `fleetflow`
2. **Clients → Create client**: OpenID Connect, client ID `apiGateway`
   - Client authentication: ON
   - Standard flow, Direct access grants, Service accounts roles: checked
   - Valid redirect URIs: `http://localhost:9000/*`
3. Client `apiGateway` → **Roles**: create `admin` and `user`
4. **Clients → Create client** (for the Angular frontend, no client secret in browser):
   - Client ID: `fleetflow-frontend`
   - Client authentication: **OFF** (public client)
   - Standard flow: **ON** (Direct access grants: OFF)
   - Valid redirect URIs: `http://localhost:4200/*`
   - Valid post logout redirect URIs: `http://localhost:4200/*`
   - Web origins: `http://localhost:4200`
   - Under **Advanced**, set Proof Key for Code Exchange Code Challenge Method: `S256`
5. **Users**: create one user per role
   - fill in email, first name and last name
   - **Credentials**: set a password with Temporary OFF
   - **Role mapping**: assign the role of the `apiGateway` client

## 3. Get a token (Postman)

`POST http://localhost:8180/realms/fleetflow/protocol/openid-connect/token`, body `x-www-form-urlencoded`:

| Key | Value |
|---|---|
| grant_type | password |
| client_id | apiGateway |
| client_secret | **Credentials** tab of the client |
| username | your user |
| password | its password |

Then call the Gateway with **Authorization → Bearer Token** = `access_token` (valid for 5 minutes).

Never commit the client secret or any password.
