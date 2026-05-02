
   Design Playbook 

  This is a code bundle for Figma Design Playbook for ERP. The original project is available at https://www.figma.com/design/Cw5FABw6vDRhKF3h1UUSvC/Figma-Design-Playbook-for-ERP.

  ## Running the code

  Run `npm i` to install the dependencies.

  Run `npm run dev` to start the development server.

## Backend and Registration Email

Run the backend with:

`npm run backend`

The frontend calls the backend through `/api`.

To send a registration email to the participant's Gmail address:

1. Copy `.env.example` to `.env`
2. Put your Gmail address in `SMTP_USER`
3. Create a Gmail App Password and put it in `SMTP_PASS`
4. Set `MAIL_FROM` to the sender Gmail address
5. Start the backend again

If `.env` is not configured, registrations still work, but the backend will report that email is not configured.

## Spring Boot Delivery Exam API

This workspace also contains a Spring Boot JPA application using the package `com.klef.fsad.exam`.

Database: `fsadendexam`

Before running, update `src/main/resources/application.properties` with your MySQL username and password if they are different from:

```properties
spring.datasource.username=root
spring.datasource.password=
```

Run the Spring Boot app:

```bash
mvn spring-boot:run
```

Postman examples:

Add Delivery:

```http
POST http://localhost:8080/api/deliveries
Content-Type: application/json
```

```json
{
  "deliveryId": 101,
  "name": "Laptop Delivery",
  "date": "2026-05-02",
  "status": "Pending",
  "address": "Vijayawada",
  "customerName": "Rahul",
  "phoneNumber": "9876543210"
}
```

Delete Delivery:

```http
DELETE http://localhost:8080/api/deliveries/101
```
