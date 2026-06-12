import os
import sys
import re
import json
import zipfile
import urllib.request
import urllib.parse
from html.parser import HTMLParser

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DOWNLOADS_DIR = os.path.join(BASE_DIR, "downloads")
MOODLE_BASE_URL = "https://elearning.lokjackgsb.edu.tt"
CONFIG_FILE = os.path.join(BASE_DIR, ".moodle_config.json")

class MoodleParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sections = []
        self.current_section = None
        self.in_section_name = False
        self.in_activity = False
        self.in_instancename = False
        self.in_accesshide = False
        self.current_href = None
        self.current_name = ""

    def handle_starttag(self, tag, attrs):
        attrs_dict = dict(attrs)
        classes = attrs_dict.get('class', '')
        
        if tag in ('li', 'div') and ('section main' in classes or 'section-summary' in classes or 'section' in classes.split()):
            self.current_section = {'name': '', 'resources': []}
            self.sections.append(self.current_section)
            
        if self.current_section is not None:
            if tag in ('h3', 'h4', 'span') and 'sectionname' in classes:
                self.in_section_name = True
                
            if tag == 'li' and 'activity' in classes:
                self.in_activity = True
                
            if self.in_activity:
                if tag == 'a' and 'href' in attrs_dict:
                    href = attrs_dict['href']
                    if '/mod/resource/view.php?id=' in href or '/mod/folder/view.php?id=' in href:
                        self.current_href = href
                        self.current_name = ""
                if tag == 'span' and 'instancename' in classes:
                    self.in_instancename = True
                if tag == 'span' and 'accesshide' in classes:
                    self.in_accesshide = True

    def handle_endtag(self, tag):
        if self.in_section_name and tag in ('h3', 'h4', 'span'):
            self.in_section_name = False
            
        if self.in_accesshide and tag == 'span':
            self.in_accesshide = False
            
        if self.in_instancename and tag == 'span':
            self.in_instancename = False
            if self.current_href:
                self.current_section['resources'].append({
                    'url': self.current_href,
                    'name': self.current_name.strip()
                })
                self.current_href = None
                self.current_name = ""
                
        if self.in_activity and tag == 'li':
            self.in_activity = False

    def handle_data(self, data):
        if self.in_section_name:
            self.current_section['name'] += data
        if self.in_instancename and not self.in_accesshide:
            self.current_name += data

def sanitize_filename(name):
    name = re.sub(r'\s*(File|Folder|URL|Document|Page|Archive)\s*$', '', name, flags=re.IGNORECASE)
    name = re.sub(r'[\\/*?:"<>|]', "", name)
    return name.strip()

def get_opener(cookie_val):
    opener = urllib.request.build_opener()
    opener.addheaders.append(('Cookie', f'MoodleSession={cookie_val}'))
    return opener

def check_session_and_get_sesskey(opener):
    try:
        req = urllib.request.Request(f"{MOODLE_BASE_URL}/my/")
        response = opener.open(req)
        if response.geturl() != req.full_url and 'login' in response.geturl():
            return None
        html = response.read().decode('utf-8', errors='ignore')
        match = re.search(r'"sesskey":"([^"]+)"', html)
        if match:
            return match.group(1)
    except Exception:
        pass
    return None

def fetch_enrolled_courses(opener, sesskey):
    api_url = f"{MOODLE_BASE_URL}/lib/ajax/service.php?sesskey={sesskey}&info=core_course_get_enrolled_courses_by_timeline_classification"
    payload = [{
        "index": 0,
        "methodname": "core_course_get_enrolled_courses_by_timeline_classification",
        "args": {
            "offset": 0,
            "limit": 0,
            "classification": "all",
            "sort": "fullname"
        }
    }]
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(api_url, data=data, headers={'Content-Type': 'application/json'})
    
    try:
        response = opener.open(req)
        result = json.loads(response.read().decode('utf-8'))
        if result and not result[0].get('error'):
            courses = result[0]['data']['courses']
            return [(c['id'], c['fullname']) for c in courses]
    except Exception as e:
        print(f"Error fetching courses: {e}")
    return []

def download_file(opener, url, dest_folder, fallback_name):
    print(f"    Downloading: {fallback_name}...")
    try:
        response = opener.open(url)
        content_type = response.headers.get('Content-Type', '')
        
        if 'text/html' in content_type:
            html = response.read().decode('utf-8', errors='ignore')
            plugin_links = re.findall(r'href="(https://elearning.lokjackgsb.edu.tt/pluginfile.php/[^"]+)"', html)
            if plugin_links:
                target_url = plugin_links[0].replace('&amp;', '&')
                return download_file(opener, target_url, dest_folder, fallback_name)
            return False

        filename = None
        cd = response.headers.get('Content-Disposition')
        if cd:
            filenames = re.findall(r'filename="([^"]+)"', cd)
            if filenames:
                filename = filenames[0]
            else:
                filenames = re.findall(r"filename\*=UTF-8''([^'\"]+)", cd)
                if filenames:
                    filename = urllib.parse.unquote(filenames[0])
                    
        if not filename:
            path_segments = urllib.parse.urlparse(response.url).path.split('/')
            filename = path_segments[-1] if path_segments[-1] else fallback_name
            if not filename or '.' not in filename:
                filename = fallback_name

        filename = sanitize_filename(filename)
        dest_path = os.path.join(dest_folder, filename)
        
        with open(dest_path, 'wb') as f:
            while True:
                chunk = response.read(8192)
                if not chunk: break
                f.write(chunk)
                
        print(f"      -> Saved: {filename}")
        return True
    except Exception as e:
        print(f"      -> [Error] {e}")
        return False

def download_folder_zip(opener, folder_id, dest_folder, folder_name):
    zip_url = f"{MOODLE_BASE_URL}/mod/folder/download_folder.php?id={folder_id}"
    print(f"    Downloading folder ZIP for '{folder_name}'...")
    zip_path = os.path.join(dest_folder, f"{folder_name}.zip")
    extract_dir = os.path.join(dest_folder, folder_name)
    
    try:
        response = opener.open(zip_url)
        with open(zip_path, 'wb') as f:
            while True:
                chunk = response.read(8192)
                if not chunk: break
                f.write(chunk)
                
        if os.path.exists(zip_path) and os.path.getsize(zip_path) > 0:
            os.makedirs(extract_dir, exist_ok=True)
            with zipfile.ZipFile(zip_path, 'r') as zip_ref:
                zip_ref.extractall(extract_dir)
            print(f"      -> Extracted to: {folder_name}/")
            os.remove(zip_path)
            return True
        else:
            if os.path.exists(zip_path): os.remove(zip_path)
            return False
    except Exception as e:
        print(f"      -> [Error] {e}")
        if os.path.exists(zip_path): os.remove(zip_path)
        return False

def download_course(opener, course_id, course_name):
    course_url = f"{MOODLE_BASE_URL}/course/view.php?id={course_id}"
    print(f"\n==============================================")
    print(f"Processing Course: {course_name}")
    print(f"==============================================")
    
    try:
        response = opener.open(course_url)
        html = response.read().decode('utf-8', errors='ignore')
        
        course_dir = os.path.join(DOWNLOADS_DIR, sanitize_filename(course_name))
        os.makedirs(course_dir, exist_ok=True)
        
        parser = MoodleParser()
        parser.feed(html)
        
        total_downloads = sum(len(sec['resources']) for sec in parser.sections)
        print(f"Found {len(parser.sections)} sections and {total_downloads} downloadable resources.")
        
        for idx, sec in enumerate(parser.sections):
            name = sanitize_filename(sec['name']) or f"Section_{idx}"
            sec_dir = os.path.join(course_dir, name)
            
            has_downloads = False
            for res in sec['resources']:
                href = res['url']
                res_name = sanitize_filename(res['name'])
                
                if not has_downloads:
                    os.makedirs(sec_dir, exist_ok=True)
                    print(f"\n  --- {name} ---")
                    has_downloads = True
                    
                if '/mod/resource/view.php?id=' in href:
                    download_file(opener, href, sec_dir, res_name)
                elif '/mod/folder/view.php?id=' in href:
                    folder_match = re.search(r'id=(\d+)', href)
                    if folder_match:
                        download_folder_zip(opener, folder_match.group(1), sec_dir, res_name)
                    
        print(f"\nCompleted downloading {course_name}!\n")
        
    except Exception as e:
        print(f"An error occurred while downloading course {course_id}: {e}")

def main():
    print("Welcome to the Lok Jack GSB Moodle Downloader CLI!\n")
    
    # Load cached cookie if exists
    cookie = None
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, 'r') as f:
            try:
                data = json.load(f)
                cookie = data.get('MoodleSession')
            except:
                pass

    opener = None
    sesskey = None
    
    if cookie:
        print("Checking saved session cookie...")
        opener = get_opener(cookie)
        sesskey = check_session_and_get_sesskey(opener)
        if not sesskey:
            print("Saved session has expired.")
            cookie = None
    
    if not cookie:
        cookie = input("Please paste your MoodleSession cookie: ").strip()
        opener = get_opener(cookie)
        print("Verifying session...")
        sesskey = check_session_and_get_sesskey(opener)
        if not sesskey:
            print("Error: The cookie provided is invalid or expired. Please log in and try again.")
            sys.exit(1)
        
        # Save valid cookie
        with open(CONFIG_FILE, 'w') as f:
            json.dump({'MoodleSession': cookie}, f)
            
    print("\nSession Valid! Fetching enrolled courses...")
    courses = fetch_enrolled_courses(opener, sesskey)
    
    if not courses:
        print("No enrolled courses found.")
        sys.exit(0)
        
    print("\nYour Courses:")
    for idx, (cid, name) in enumerate(courses, 1):
        print(f"  {idx}) {name}")
        
    print("\nWhich courses would you like to download?")
    print("Enter numbers separated by commas (e.g., 1, 3) or 'all'")
    choice = input("Your choice: ").strip().lower()
    
    to_download = []
    if choice == 'all':
        to_download = courses
    else:
        indices = [i.strip() for i in choice.split(',')]
        for i in indices:
            if i.isdigit():
                idx = int(i) - 1
                if 0 <= idx < len(courses):
                    to_download.append(courses[idx])
                    
    if not to_download:
        print("No valid courses selected. Exiting.")
        sys.exit(0)
        
    print(f"\nStarting download for {len(to_download)} course(s)...\n")
    for cid, name in to_download:
        download_course(opener, cid, name)
        
    print(f"All selected downloads are complete! Files are saved in: {DOWNLOADS_DIR}")

if __name__ == "__main__":
    main()
