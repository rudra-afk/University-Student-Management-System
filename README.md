# Student-Courses-Microservice

The Student Service Portal is a Spring Boot microservice developed as part of a microservices-based online course application. It provides the main student-facing functionality, including student registration, login, viewing available courses, course enrolment, viewing enrolments, updating student profile details and checking graduation eligibility.

This service integrates with two other microservices: the Finance service and the Library service. These services are kept separate to follow a microservices architecture, where each service has its own responsibility while sharing one MySQL database in the Docker setup.

### Finance Service Integration

The Student service communicates with the Finance service using REST client calls through OpenFeign. When a student account is created, the Student service sends a request to the Finance service to create a finance account for that student. When the student enrols in a course, the Student service sends a request to the Finance service to create an invoice for the course fee. The returned invoice reference is stored with the enrolment record. Graduation eligibility is also checked through the Finance service by verifying whether the student has any outstanding balance.

### Library Service Integration

The Student service also integrates with the Library service using REST client calls. When a student is created, the Student service sends a request to the Library service to create a library member account. This allows the student to be recognised by the Library service as part of the wider student portal system.

### Admin Functionality

The portal includes a default admin user who can log in to manage courses and view student-related information. The admin can add and delete courses, view registered students, view student profiles, check enrolments and review graduation eligibility.

### User Interface

A simple browser-based user interface is included under the `static` resources folder. Students can register, log in, view courses, enrol in courses, view their enrolments, update their profile and check graduation eligibility. The admin interface provides separate pages for managing courses and viewing student data.

This project demonstrates key service-computing concepts including service-oriented architecture, microservices, dependency injection, loose coupling, REST server endpoints, REST client communication, database persistence using Spring Data JPA and configuration management using `application.yaml`.

### Running All Services With Docker

The repository includes a single root `docker-compose.yml` that starts:

- MySQL 8 with one shared database: `student_services_db`
- Student Portal login on `http://localhost:8080`
- Student Service through `http://localhost:8080/student/`
- Finance Service through `http://localhost:8080/finance/`
- Library Service through `http://localhost:8080/library/`
- Eureka Server through `http://localhost:8080/eureka/`

Start Docker Desktop, then run this from the repository root:

```bash
docker compose up --build
```

If you previously ran the older multi-database setup, reset the MySQL volume once so Docker creates the new shared database:

```bash
docker compose down -v
docker compose up --build
```

The Student service uses Eureka service names to call `finance-service` and `library-service` through OpenFeign. Only the main dashboard is exposed to the host; the service ports stay internal to Docker.

Open `http://localhost:8080` to go directly to the Student Portal login page.
