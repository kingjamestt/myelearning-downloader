import os
import sys
import re
import zipfile
import urllib.request
import urllib.parse
from html.parser import HTMLParser

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DOWNLOADS_DIR = os.path.join(BASE_DIR, "downloads")
MOODLE_BASE_URL = "https://elearning.lokjackgsb.edu.tt"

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
        
        # Section detection
        if tag in ('li', 'div') and ('section main' in classes or 'section-summary' in classes or 'section' in classes.split()):
            self.current_section = {'name': '', 'resources': []}
            self.sections.append(self.current_section)
            
        # Section name
        if self.current_section is not None:
            if tag in ('h3', 'h4', 'span') and 'sectionname' in classes:
                self.in_section_name = True
                
            # Activity detection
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

def download_file(opener, url, dest_folder, fallback_name):
    print(f"  Downloading: {fallback_name}...")
    try:
        response = opener.open(url)
        content_type = response.headers.get('Content-Type', '')
        
        # Follow plugin links if wrapper HTML is returned
        if 'text/html' in content_type:
            html = response.read().decode('utf-8', errors='ignore')
            plugin_links = re.findall(r'href="(https://elearning.lokjackgsb.edu.tt/pluginfile.php/[^"]+)"', html)
            if plugin_links:
                target_url = plugin_links[0].replace('&amp;', '&')
                print(f"    Redirecting to: {target_url}")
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
                
        print(f"    Saved: {filename}")
        return True
    except Exception as e:
        print(f"    [Error] {e}")
        return False

def download_folder_zip(opener, folder_id, dest_folder, folder_name):
    zip_url = f"{MOODLE_BASE_URL}/mod/folder/download_folder.php?id={folder_id}"
    print(f"  Downloading folder ZIP for '{folder_name}'...")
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
            print(f"    Extracted folder to: {folder_name}/")
            os.remove(zip_path)
            return True
        else:
            if os.path.exists(zip_path): os.remove(zip_path)
            return False
    except Exception as e:
        print(f"    [Error] {e}")
        if os.path.exists(zip_path): os.remove(zip_path)
        return False

def main():
    if len(sys.argv) < 3:
        print("Usage: python download_moodle.py <cookie> <course_id>")
        sys.exit(1)
        
    moodle_session = sys.argv[1]
    course_id = sys.argv[2]
    
    # Configure urllib opener with cookie
    opener = urllib.request.build_opener()
    opener.addheaders.append(('Cookie', f'MoodleSession={moodle_session}'))
    
    course_url = f"{MOODLE_BASE_URL}/course/view.php?id={course_id}"
    print(f"Fetching course page: {course_url}")
    
    try:
        response = opener.open(course_url)
        if response.geturl() != course_url and 'login' in response.geturl():
            print("Error: Invalid or expired MoodleSession cookie.")
            sys.exit(1)
            
        html = response.read().decode('utf-8', errors='ignore')
        
        # Course title
        title_match = re.search(r'<h1[^>]*>(.*?)</h1>', html, re.IGNORECASE | re.DOTALL)
        if title_match:
            course_title = sanitize_filename(re.sub(r'<[^>]+>', '', title_match.group(1)))
        else:
            course_title = "Course_" + course_id
            
        course_dir = os.path.join(DOWNLOADS_DIR, course_title)
        os.makedirs(course_dir, exist_ok=True)
        
        parser = MoodleParser()
        parser.feed(html)
        
        for idx, sec in enumerate(parser.sections):
            name = sanitize_filename(sec['name']) or f"Section_{idx}"
            sec_dir = os.path.join(course_dir, name)
            
            has_downloads = False
            for res in sec['resources']:
                href = res['url']
                res_name = sanitize_filename(res['name'])
                
                if not has_downloads:
                    os.makedirs(sec_dir, exist_ok=True)
                    print(f"\n--- Section: {name} ---")
                    has_downloads = True
                    
                if '/mod/resource/view.php?id=' in href:
                    download_file(opener, href, sec_dir, res_name)
                elif '/mod/folder/view.php?id=' in href:
                    folder_match = re.search(r'id=(\d+)', href)
                    if folder_match:
                        download_folder_zip(opener, folder_match.group(1), sec_dir, res_name)
                    
        print("\nAll downloads completed successfully!")
        
    except Exception as e:
        print(f"An error occurred: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
