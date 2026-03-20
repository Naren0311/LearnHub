# LearnHub — Flask + HTML/CSS/JS

Converted from React (JSX) to plain HTML + CSS + JS with Python Flask backend.

## Project Structure
```
flask_project/
├── app.py                  ← Flask backend (all API routes)
├── schema.sql              ← MySQL database setup
├── requirements.txt        ← Python packages
├── templates/              ← HTML pages
│   ├── home.html
│   ├── login.html
│   ├── signup.html
│   ├── courses.html
│   ├── focus.html
│   ├── admin_dashboard.html
│   ├── add_course.html
│   ├── update_course.html
│   └── delete_course.html
└── static/
    ├── css/
    │   ├── style.css       ← Main styles
    │   └── focus.css       ← Focus page styles
    └── js/
        ├── login.js
        ├── signup.js
        ├── courses.js
        ├── admin_dashboard.js
        ├── add_course.js
        ├── update_course.js
        ├── delete_course.js
        └── focus.js
```

## Setup Steps

### 1. Set up MySQL
```sql
-- Open MySQL and run:
source schema.sql;
```

### 2. Edit DB password in app.py
Open `app.py` and change:
```python
'password': 'your_password',   # ← put your MySQL password here
```

### 3. Install Python packages
```bash
pip install -r requirements.txt
```

### 4. Run the app
```bash
python app.py
```

### 5. Open in browser
```
http://localhost:5000
```

## Pages & Routes

| URL | Page |
|-----|------|
| `/` | Home |
| `/login` | Login (User + Admin) |
| `/signup` | Register |
| `/courses` | Browse courses (login required) |
| `/focus` | Focus timer (login required) |
| `/admin/dashboard` | Admin: manage courses |
| `/admin/add-course` | Admin: add course |
| `/admin/update-course/<id>` | Admin: edit course |
| `/admin/delete-course/<id>` | Admin: delete course |

## Admin Login
- Username: `admin`
- Password: `123@`

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/register` | Register new user |
| POST | `/login` | User login |
| POST | `/logout` | Logout |
| GET | `/api/courses` | List all courses |
| POST | `/createCourse` | Create course |
| POST | `/addWeeks` | Add weeks + questions |
| GET | `/api/course/<id>` | Get course details |
| PUT | `/api/course/<id>` | Update course |
| DELETE | `/api/course/<id>` | Delete course |
| POST | `/api/focus/session` | Create focus session |
| POST | `/api/focus/segment` | Save segment |
| POST | `/api/focus/session/complete` | Complete session |
| GET | `/api/focus/series` | Get progress chart data |
