from flask import Flask, request, jsonify, render_template, session
from flask_cors import CORS
import mysql.connector
import hashlib
import os

app = Flask(__name__)
app.secret_key = 'your_secret_key_here'
CORS(app, supports_credentials=True)

# ── DB CONFIG ──────────────────────────────────────────────
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': 'Naka@558',   # <-- enter your MySQL password here
    'database': 'course_db'
}

def get_db():
    return mysql.connector.connect(**DB_CONFIG)

def hash_password(pw):
    return hashlib.sha256(pw.encode()).hexdigest()

# ── PAGE ROUTES ────────────────────────────────────────────
@app.route('/')
def home():
    return render_template('home.html')

@app.route('/login')
def login_page():
    return render_template('login.html')

@app.route('/signup')
def signup_page():
    return render_template('signup.html')

@app.route('/courses')
def courses_page():
    if 'user_id' not in session:
        return render_template('login.html')
    return render_template('courses.html')

@app.route('/focus')
def focus_page():
    if 'user_id' not in session:
        return render_template('login.html')
    return render_template('focus.html')

@app.route('/admin/dashboard')
def admin_dashboard():
    return render_template('admin_dashboard.html')

@app.route('/admin/add-course')
def add_course_page():
    return render_template('add_course.html')

@app.route('/admin/update-course/<int:course_id>')
def update_course_page(course_id):
    return render_template('update_course.html', course_id=course_id)

@app.route('/admin/delete-course/<int:course_id>')
def delete_course_page(course_id):
    return render_template('delete_course.html', course_id=course_id)

# ── AUTH API ───────────────────────────────────────────────
@app.route('/register', methods=['POST'])
def register():
    data = request.json
    try:
        db = get_db()
        cur = db.cursor()
        cur.execute("SELECT id FROM users WHERE email=%s", (data['email'],))
        if cur.fetchone():
            return jsonify({'error': 'Email already registered'}), 400
        cur.execute(
            "INSERT INTO users (full_name, dob, gender, email, phone, address, password) VALUES (%s,%s,%s,%s,%s,%s,%s)",
            (data['fullName'], data['dob'], data['gender'], data['email'],
             data['phone'], data['address'], hash_password(data['password']))
        )
        db.commit()
        return jsonify({'message': 'Registration successful!'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/login', methods=['POST'])
def login():
    data = request.json
    try:
        db = get_db()
        cur = db.cursor(dictionary=True)
        cur.execute("SELECT * FROM users WHERE email=%s AND password=%s",
                    (data['email'], hash_password(data['password'])))
        user = cur.fetchone()
        if user:
            session['user_id'] = user['id']
            session['user_name'] = user['full_name']
            return jsonify({'message': 'Login successful', 'userId': user['id']}), 200
        return jsonify({'error': 'Invalid credentials'}), 401
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logged out'}), 200

@app.route('/api/dashboard/user')
def get_current_user():
    if 'user_id' not in session:
        return jsonify({'error': 'Not logged in'}), 401
    return jsonify({'userId': session['user_id'], 'userName': session.get('user_name', '')})

# ── COURSE API ─────────────────────────────────────────────
@app.route('/api/courses', methods=['GET'])
def get_courses():
    try:
        db = get_db()
        cur = db.cursor(dictionary=True)
        cur.execute("SELECT * FROM courses")
        courses = cur.fetchall()
        return jsonify(courses), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/createCourse', methods=['POST'])
def create_course():
    data = request.json
    try:
        db = get_db()
        cur = db.cursor()
        cur.execute(
            "INSERT INTO courses (course_name, author_name, author_image, domain_name, about_course) VALUES (%s,%s,%s,%s,%s)",
            (data['courseName'], data['authorName'], data['authorImage'], data['domainName'], data['aboutCourse'])
        )
        db.commit()
        course_id = cur.lastrowid
        return jsonify({'courseId': course_id, 'message': 'Course created'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/addWeeks', methods=['POST'])
def add_weeks():
    data = request.json
    course_id = data['courseId']
    try:
        db = get_db()
        cur = db.cursor()
        for i, week in enumerate(data['weeks']):
            cur.execute(
                "INSERT INTO weeks (course_id, week_index, week_title, week_video) VALUES (%s,%s,%s,%s)",
                (course_id, i, week['weekTitle'], week['weekVideo'])
            )
            week_id = cur.lastrowid
            for q in week.get('questions', []):
                if q.get('questionText') and q.get('correctAnswer'):
                    cur.execute(
                        "INSERT INTO questions (week_id, question_text, option_a, option_b, option_c, option_d, correct_answer) VALUES (%s,%s,%s,%s,%s,%s,%s)",
                        (week_id, q['questionText'], q['optionA'], q['optionB'], q['optionC'], q['optionD'], q['correctAnswer'])
                    )
        db.commit()
        return jsonify({'message': 'Weeks and questions added'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/api/course/<int:course_id>', methods=['GET'])
def get_course(course_id):
    try:
        db = get_db()
        cur = db.cursor(dictionary=True)
        cur.execute("SELECT * FROM courses WHERE id=%s", (course_id,))
        course = cur.fetchone()
        if not course:
            return jsonify({'error': 'Course not found'}), 404
        cur.execute("SELECT * FROM weeks WHERE course_id=%s ORDER BY week_index", (course_id,))
        weeks = cur.fetchall()
        for w in weeks:
            cur.execute("SELECT * FROM questions WHERE week_id=%s", (w['id'],))
            w['questions'] = cur.fetchall()
        course['weeks'] = weeks
        return jsonify(course), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/api/course/<int:course_id>', methods=['PUT'])
def update_course(course_id):
    data = request.json
    try:
        db = get_db()
        cur = db.cursor()
        cur.execute(
            "UPDATE courses SET course_name=%s, author_name=%s, domain_name=%s, about_course=%s WHERE id=%s",
            (data['courseName'], data['authorName'], data['domainName'], data['aboutCourse'], course_id)
        )
        db.commit()
        return jsonify({'message': 'Course updated'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/api/course/<int:course_id>', methods=['DELETE'])
def delete_course(course_id):
    try:
        db = get_db()
        cur = db.cursor()
        cur.execute("DELETE FROM courses WHERE id=%s", (course_id,))
        db.commit()
        return jsonify({'message': 'Course deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

# ── FOCUS SESSION API ──────────────────────────────────────
@app.route('/api/focus/session', methods=['POST'])
def create_focus_session():
    data = request.json
    try:
        db = get_db()
        cur = db.cursor()
        cur.execute(
            "INSERT INTO focus_sessions (student_id, total_minutes, segment_minutes) VALUES (%s,%s,%s)",
            (data['studentId'], data['totalMinutes'], data['segmentMinutes'])
        )
        db.commit()
        return jsonify({'sessionId': cur.lastrowid}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/api/focus/segment', methods=['POST'])
def save_segment():
    data = request.json
    try:
        db = get_db()
        cur = db.cursor()
        cur.execute(
            "INSERT INTO focus_segments (session_id, seg_index, seg_length_s, active_s, away_s, tab_switches, score) VALUES (%s,%s,%s,%s,%s,%s,%s)",
            (data['sessionId'], data['segIndex'], data['segLengthS'], data['activeS'], data['awayS'], data['tabSwitches'], data['score'])
        )
        db.commit()
        return jsonify({'message': 'Segment saved'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/api/focus/session/complete', methods=['POST'])
def complete_session():
    data = request.json
    try:
        db = get_db()
        cur = db.cursor()
        cur.execute(
            "UPDATE focus_sessions SET overall_score=%s, completed_at=NOW() WHERE id=%s",
            (data['overallScore'], data['sessionId'])
        )
        db.commit()
        return jsonify({'message': 'Session completed'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/api/focus/series')
def focus_series():
    student_id = request.args.get('studentId')
    range_val = request.args.get('range', 'today')
    try:
        db = get_db()
        cur = db.cursor(dictionary=True)
        date_filter = {
            'today': 'DATE(fs.created_at) = CURDATE()',
            'yesterday': 'DATE(fs.created_at) = CURDATE() - INTERVAL 1 DAY',
            'week': 'fs.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)',
            'month': 'fs.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)',
        }.get(range_val, 'DATE(fs.created_at) = CURDATE()')
        cur.execute(f"""
            SELECT DATE(fs.created_at) as day,
                   COUNT(seg.id) as segment_count,
                   SUM(seg.seg_length_s) as total_seconds,
                   ROUND(SUM(seg.score * seg.seg_length_s) / NULLIF(SUM(seg.seg_length_s),0)) as weighted_score
            FROM focus_sessions fs
            LEFT JOIN focus_segments seg ON seg.session_id = fs.id
            WHERE fs.student_id = %s AND {date_filter}
            GROUP BY DATE(fs.created_at)
            ORDER BY day
        """, (student_id,))
        series = cur.fetchall()
        cur.execute(f"""
            SELECT COUNT(seg.id) as segment_count,
                   SUM(seg.seg_length_s) as total_seconds,
                   ROUND(SUM(seg.score * seg.seg_length_s) / NULLIF(SUM(seg.seg_length_s),0)) as weighted_score
            FROM focus_sessions fs
            LEFT JOIN focus_segments seg ON seg.session_id = fs.id
            WHERE fs.student_id = %s AND {date_filter}
        """, (student_id,))
        summary = cur.fetchone()
        for row in series:
            for k, v in row.items():
                if hasattr(v, 'isoformat'):
                    row[k] = str(v)
        return jsonify({'series': series, 'summary': summary or {}}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

# ── QUIZ SCORES API ───────────────────────────────────────
@app.route('/api/quiz/save', methods=['POST'])
def save_quiz_score():
    data = request.json
    try:
        db = get_db()
        cur = db.cursor()
        cur.execute("""
            INSERT INTO quiz_scores (student_id, course_id, week_id, score, total, attempted_at)
            VALUES (%s, %s, %s, %s, %s, NOW())
        """, (data['studentId'], data['courseId'], data['weekId'], data['score'], data['total']))
        db.commit()
        return jsonify({'message': 'Score saved'}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

@app.route('/api/quiz/scores')
def get_quiz_scores():
    student_id = request.args.get('studentId')
    try:
        db = get_db()
        cur = db.cursor(dictionary=True)
        cur.execute("""
            SELECT qs.id, qs.score, qs.total, qs.attempted_at,
                   c.course_name, w.week_title, w.week_index,
                   ROUND((qs.score/qs.total)*100) as percentage
            FROM quiz_scores qs
            JOIN courses c ON c.id = qs.course_id
            JOIN weeks w ON w.id = qs.week_id
            WHERE qs.student_id = %s
            ORDER BY qs.attempted_at DESC LIMIT 50
        """, (student_id,))
        scores = cur.fetchall()
        for row in scores:
            for k,v in row.items():
                if hasattr(v,'isoformat'): row[k]=str(v)
        cur.execute("""
            SELECT YEARWEEK(attempted_at,1) as week_key,
                   MIN(DATE(attempted_at)) as week_start,
                   COUNT(*) as attempts,
                   ROUND(AVG((score/total)*100)) as avg_pct
            FROM quiz_scores WHERE student_id=%s
            GROUP BY YEARWEEK(attempted_at,1)
            ORDER BY week_key DESC LIMIT 8
        """, (student_id,))
        weekly = cur.fetchall()
        for row in weekly:
            for k,v in row.items():
                if hasattr(v,'isoformat'): row[k]=str(v)
        return jsonify({'scores': scores, 'weekly': weekly}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        db.close()

if __name__ == '__main__':
    app.run(debug=True, port=5000)
