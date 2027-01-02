#!/usr/bin/env python3
"""試し乗り版（http://localhost:8791/ と 8792）で撮った写真とコメントを、このMacのフォルダに書く。
使い方: python3 photo_server.py 保存先フォルダ [ポート=8793]
保存先/YYYY-MM-DD/HHMMSS-mmm_コース.jpg と同名の .json（場面の記録とコメント）、保存先/一覧.md（新しい順）。"""
import sys,os,json,re,struct,threading
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
ROOT=os.path.abspath(sys.argv[1]);PORT=int(sys.argv[2]) if len(sys.argv)>2 else 8793
# 8794 は動作確認用
OK={f'http://{h}:{p}' for h in('localhost','127.0.0.1') for p in(8791,8792,8794)}
ID=re.compile(r'(\d{4})(\d\d)(\d\d)-(\d{6}-\d{3})');LOCK=threading.Lock()
def write(p,b):
    t=p+'.tmp'
    with open(t,'wb') as f:f.write(b)
    os.replace(t,p)
def find(i):
    m=ID.fullmatch(i or '')
    if not m:return None
    d=os.path.join(ROOT,'-'.join(m.groups()[:3]))
    if os.path.isdir(d):
        for f in os.listdir(d):
            if f.startswith(m[4]+'_') and f.endswith('.json'):return os.path.join(d,f)
# 数字だけの並びは1行にまとめて読みやすくする
def dump(p,o):write(p,re.sub(r'\[\n[\s\d.,eE+-]+\]',lambda m:re.sub(r'\s+','',m[0]),json.dumps(o,ensure_ascii=False,indent=1)).encode())
def listing():
    out=['# 試し乗りの写真とコメント（新しい順・自動で作成）','']
    for d in sorted((x for x in os.listdir(ROOT) if re.fullmatch(r'\d{4}-\d\d-\d\d',x)),reverse=True):
        out+=['## '+d,'']
        for f in sorted((x for x in os.listdir(os.path.join(ROOT,d)) if x.endswith('.json')),reverse=True):
            try:
                with open(os.path.join(ROOT,d,f),encoding='utf8') as h:o=json.load(h)
            except ValueError:continue
            n=' '.join(o.get('comment','').split()) or '（コメントなし）'
            out.append(f"- [{o.get('at2','')} {o.get('courseName','')} {o.get('where','')}]({d}/{f[:-5]}.jpg)：{n}")
        out.append('')
    write(os.path.join(ROOT,'一覧.md'),'\n'.join(out).encode())
class H(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def end(self,c,t=''):
        b=t.encode();self.send_response(c);o=self.headers.get('Origin')
        if o in OK:self.send_header('Access-Control-Allow-Origin',o);self.send_header('Access-Control-Allow-Headers','content-type')
        self.send_header('Vary','Origin');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    def do_OPTIONS(self):self.end(204)
    def do_GET(self):self.end(200,'ok') if self.path=='/ping' else self.end(404)
    def do_POST(self):
        n=int(self.headers.get('Content-Length') or 0)
        # 試し乗り版のページ以外からは書かせない
        if self.headers.get('Origin') not in OK or self.headers.get('Host') not in(f'127.0.0.1:{PORT}',f'localhost:{PORT}'):self.close_connection=True;return self.end(403)
        if not 0<n<30_000_000:self.close_connection=True;return self.end(413)
        b=self.rfile.read(n)
        try:
            with LOCK:
                if self.path=='/shot':
                    k=struct.unpack('<I',b[:4])[0];o=json.loads(b[4:4+k]);jpg=b[4+k:];m=ID.fullmatch(o['id'])
                    if not m or jpg[:2]!=b'\xff\xd8':return self.end(400)
                    d=os.path.join(ROOT,'-'.join(m.groups()[:3]));os.makedirs(d,exist_ok=True)
                    p=os.path.join(d,m[4]+'_'+(re.sub(r'[^a-z0-9]','',str(o.get('course','')))[:24] or 'x'))
                    if not os.path.exists(p+'.json'):write(p+'.jpg',jpg);dump(p+'.json',{'comment':'',**o})
                elif self.path=='/note':
                    o=json.loads(b);p=find(o['id'])
                    if not p:return self.end(404)
                    with open(p,encoding='utf8') as h:r=json.load(h)
                    r['comment']=str(o['note'])[:5000];dump(p,r)
                else:return self.end(404)
                listing()
        except (ValueError,KeyError,TypeError,struct.error):return self.end(400)
        self.end(200,'ok')
if __name__=='__main__':
    os.makedirs(ROOT,exist_ok=True)
    ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever()
