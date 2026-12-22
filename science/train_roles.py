"""Offline training. All text inputs are public titles or a user-provided labelled CSV."""
import argparse, csv, json, re, hashlib
from pathlib import Path
from collections import Counter
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, f1_score, precision_recall_fscore_support, confusion_matrix
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.naive_bayes import ComplementNB
from sklearn.svm import LinearSVC

ROOT=Path(__file__).resolve().parent.parent
DEFAULT=ROOT/'science/title_labels.csv'
SEED=41
MARGIN=.20
def clean(text):
    return ' '.join(re.findall('[a-z0-9+#]+',text.lower()))
def features(text):
    for word in clean(text).split():
        yield 'w:'+word
        token='^'+word+'$'
        for size in (3,4):
            for i in range(len(token)-size+1):
                yield token[i:i+size]

def make_vectorizer():
    return TfidfVectorizer(analyzer=features,min_df=2,sublinear_tf=True)
def model():
    return LinearSVC(C=1.0,class_weight='balanced',random_state=SEED,dual=True,max_iter=8000)

# Small transparent comparator. The test folds never contribute to the vectorizer.
KEYWORDS=[
 ('testing','qa|sdet|test'), ('security','security|cybersecurity|soc'),
 ('enterprise','salesforce|oracle|workday|sap'), ('support','technical support|it support|service desk'),
 ('ai','machine learning|ai engineer|data scientist|ml engineer'),
 ('pipelines','data engineer|analytics engineer'), ('analytics','data analyst|bi analyst|business intelligence'),
 ('interfaces','frontend|front end|mobile|ios|android'), ('cloud','devops|site reliability|cloud engineer'),
 ('software','backend|full stack|java developer|python developer')]
def keyword(t):
    return next((k for k,pat in KEYWORDS if re.search(r'\b(?:'+pat+r')\b', clean(t))), 'other')
def load(src):
    rows={}
    with src.open(encoding="utf-8-sig",newline="") as file:
        raw=list(csv.DictReader(file))
    for row in raw:
        key=clean(row['title'])
        assert key and row['board'] and row['family']
        if key in rows:
            assert rows[key]['family']==row['family'], 'Conflicting labels for '+key
        else:
            rows[key]=row
    return raw,list(rows.values())
def run(src,out):
    raw,rows=load(src)
    y=np.array([v['family'] for v in rows])
    labels=np.unique(y)
    t=np.array([v['title'] for v in rows])
    groups=np.array([v['board'].lower() for v in rows])
    assert len(np.unique(groups))>=5 and set(labels)=={k for k,_ in KEYWORDS}|{'other'}
    split=StratifiedGroupKFold(n_splits=5,shuffle=True,random_state=SEED)
    out.mkdir(exist_ok=True,parents=True)
    guesses={k:np.full(len(y),'',dtype='<U32') for k in ['Majority','Keywords','Complement NB','Linear SVM']}
    guesses['Keywords'][:]=list(map(keyword,t))
    folds=np.zeros(len(t),dtype=int)
    margins=np.zeros(len(t))
    for fold,(train,test) in enumerate(split.split(t,y,groups),1):
        assert not set(groups[train])&set(groups[test])
        assert len(set(y[train]))==len(labels)
        folds[test]=fold
        vect=make_vectorizer()
        X=vect.fit_transform(t[train])
        Z=vect.transform(t[test])
        guesses['Majority'][test]=Counter(y[train]).most_common(1)[0][0]
        guesses['Complement NB'][test]=ComplementNB().fit(X,y[train]).predict(Z)
        m=model().fit(X,y[train])
        guesses['Linear SVM'][test]=m.predict(Z)
        sc=np.sort(m.decision_function(Z))
        margins[test]=sc[:,-1]-sc[:,-2]
    assert np.all(folds)
    pred=guesses['Linear SVM']
    p,r,f,n=precision_recall_fscore_support(y,pred,labels=labels,zero_division=0)
    keep=margins>=MARGIN
    results={'records':len(raw),'distinct':len(rows),'boards':len(set(groups)),'folds':5,
             'date':max(v['collected'] for v in raw),'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),
             'metrics':{k:{'accuracy':round(accuracy_score(y,v),4),'macroF1':round(f1_score(y,v,average='macro'),4)} for k,v in guesses.items()},
             'families':[{'id':str(c),'n':int(n[i]),'precision':round(float(p[i]),4),'recall':round(float(r[i]),4),'f1':round(float(f[i]),4)} for i,c in enumerate(labels)],
             'confusion':confusion_matrix(y,pred,labels=labels).tolist(),
             'coverage':round(float(keep.mean()),4),'retainedAccuracy':round(accuracy_score(y[keep],pred[keep]),4) if any(keep) else 0,
             'foldAccuracy':[round(accuracy_score(y[folds==i],pred[folds==i]),4) for i in range(1,6)]}
    (out/'role_metrics.json').write_text(json.dumps(results,indent=2)+'\n')
    with (out/'role_predictions.csv').open('w',newline='',encoding='utf-8') as file:
        writer=csv.writer(file,lineterminator='\n')
        writer.writerow(['title','board','fold','actual','predicted','margin','baseline'])
        writer.writerows(zip(t,groups,folds,y,pred,margins.round(5),guesses['Keywords']))
    vec=make_vectorizer()
    X=vec.fit_transform(t)
    m=model().fit(X,y)
    packed={'classes':labels.tolist(),'minMargin':MARGIN,'intercept':m.intercept_.round(7).tolist(),
            'terms':{term:[round(float(vec.idf_[i]),7),*m.coef_[:,i].round(7).tolist()] for i,term in enumerate(vec.get_feature_names_out())}}
    (out/'role_model.json').write_text(json.dumps(packed,separators=(',',':'))+'\n')
    # Regression fixtures for cross-language inference, distinct from test metrics.
    scores=m.decision_function(X)
    checks=[dict(title=str(s),label=str(labels[a.argmax()]),scores=a.round(6).tolist()) for s,a in zip(t,scores)]
    (out/'role_checks.json').write_text(json.dumps(checks,separators=(',',':'))+'\n')
    print(json.dumps({k:results[k] for k in ['records','distinct','boards','metrics','coverage','retainedAccuracy','foldAccuracy']},indent=2))
    return results

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--data',type=Path,default=DEFAULT)
    cli.add_argument('--out',type=Path,default=ROOT/'model')
    args=cli.parse_args()
    run(args.data,args.out)
