from flask import Flask, render_template, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import os

app = Flask(__name__)
app.secret_key = "weightless_ultimate_edition"

# For Vercel, we use /tmp for the database so it has write permissions, 
# but remember: this resets frequently on serverless hosts.
basedir = os.path.abspath(os.path.dirname(__file__))
db_path = os.path.join(basedir, 'database.db')

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + db_path
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

class GlobalStat(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    total_words_released = db.Column(db.Integer, default=0)

class JournalEntry(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    word_count = db.Column(db.Integer)
    mood_before = db.Column(db.String(50))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

with app.app_context():
    db.create_all()
    if not GlobalStat.query.first():
        db.session.add(GlobalStat(total_words_released=0))
        db.session.commit()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/burn', methods=['POST'])
def burn_thoughts():
    data = request.json
    content = data.get('content', '').strip()
    current_words = len(content.split())
    
    stats = GlobalStat.query.first()
    stats.total_words_released += current_words
    
    new_entry = JournalEntry(content=content, word_count=current_words, mood_before=data.get('mood_before'))
    db.session.add(new_entry)
    db.session.commit()
    
    return jsonify(total=stats.total_words_released)

@app.route('/api/stats', methods=['GET'])
def get_stats():
    stats = GlobalStat.query.first()
    return jsonify(total=stats.total_words_released)

# For Vercel deployment
app.debug = False