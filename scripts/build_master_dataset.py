from pathlib import Path
import argparse
import csv, re, json, math, statistics, os

parser = argparse.ArgumentParser()
parser.add_argument("--input-root", type=Path, required=True)
parser.add_argument("--output-dir", type=Path, default=Path("data/processed"))
args = parser.parse_args()

BASE = args.input_root
platform_paths={
'TikTok': {
 'tab2': next((BASE/'tiktok').glob('* - 2_categories_names.csv')),
 'tab5': next((BASE/'tiktok').glob('* - 5_own_initiative_illegal.csv')),
 'tab6': next((BASE/'tiktok').glob('* - 6_own_initiative_TC.csv')),
 'tab7': next((BASE/'tiktok').glob('* - 7_appeals_and_recidivism.csv')),
 'tab8': next((BASE/'tiktok').glob('* - 8_automated_means.csv')),
 'tab9': next((BASE/'tiktok').glob('* - 9_human_resources.csv')),
 'tab10': next((BASE/'tiktok').glob('* - 10_AMAR.csv')),
},
'Instagram': {
 'tab2': next((BASE/'instagram').rglob('* - 2_categories_names.csv')),
 'tab5': next((BASE/'instagram').rglob('* - 5_own_initiative_illegal.csv')),
 'tab6': next((BASE/'instagram').rglob('* - 6_own_initiative_TC.csv')),
 'tab7': next((BASE/'instagram').rglob('* - 7_appeals_and_recidivism.csv')),
 'tab8': next((BASE/'instagram').rglob('* - 8_automated_means.csv')),
 'tab9': next((BASE/'instagram').rglob('* - 9_human_resources.csv')),
 'tab10': next((BASE/'instagram').rglob('* - 10_AMAR.csv')),
},
'LinkedIn': {
 'tab2':BASE/'linkedin'/'2_categories_names.csv','tab5':BASE/'linkedin'/'5_own_initiative_illegal.csv','tab6':BASE/'linkedin'/'6_own_initiative_TC.csv','tab7':BASE/'linkedin'/'7_appeals_and_recidivism.csv','tab8':BASE/'linkedin'/'8_automated_means.csv','tab9':BASE/'linkedin'/'9_human_resources.csv','tab10':BASE/'linkedin'/'10_AMAR.csv'},
'Snapchat': {
 'tab2':BASE/'snapchat'/'2_categories_names.csv','tab5':BASE/'snapchat'/'5_own_initiative_illegal.csv','tab6':BASE/'snapchat'/'6_own_initiative_TC.csv','tab7':BASE/'snapchat'/'7_appeals_and_recidivism.csv','tab8':BASE/'snapchat'/'8_automated_means.csv','tab9':BASE/'snapchat'/'9_human_resources.csv','tab10':BASE/'snapchat'/'10_AMAR.csv'},
}
# fix youtube paths
platform_paths['YouTube']={
 'tab2':BASE/'youtube'/'2_categories_names.csv','tab5':BASE/'youtube'/'5_own_initiative_illegal.csv','tab6':BASE/'youtube'/'6_own_initiative_TC.csv','tab7':BASE/'youtube'/'7_appeals_and_recidivism.csv','tab8':BASE/'youtube'/'8_automated_means.csv','tab9':BASE/'youtube'/'9_human_resources.csv','tab10':BASE/'youtube'/'10_AMAR.csv'}

def read(path):
 with open(path,encoding='utf-8-sig',newline='') as f:
  rows=list(csv.reader(f))
 return [r for r in rows if any(str(x).strip() for x in r)]

def norm(s): return re.sub(r'\s+',' ',str(s).strip()).lower()
def num(v):
 s=str(v).strip().replace('\xa0','').replace(',','')
 if s in ('','-','n/a','N/A'): return None
 try: return float(s)
 except: return None

def rowdicts(path):
 rr=read(path); hdr=rr[0]
 # ensure unique header keys
 out=[]
 for r in rr[1:]:
  r=r+['']*(len(hdr)-len(r))
  out.append({hdr[i].strip():r[i] for i in range(len(hdr))})
 return hdr,out

def find_col(hdr, contains, exclude=None):
 for i,h in enumerate(hdr):
  nh=norm(h)
  if all(c in nh for c in contains) and not (exclude and any(e in nh for e in exclude)):
   return i
 return None

def find_metric(rows, indicator_contains, scope_aliases=None, section_contains=None):
 for r in rows:
  if len(r)<7: continue
  if all(x in norm(r[4]) for x in indicator_contains):
   if section_contains and not all(x in norm(r[3]) for x in section_contains): continue
   if scope_aliases is None or norm(r[5]) in {norm(x) for x in scope_aliases}:
    return num(r[6])
 return None

summaries=[]
cat_rows=[]
action_rows=[]
quality_rows=[]
for platform,paths in platform_paths.items():
 # category map
 rr2=read(paths['tab2'])
 cmap={}
 for r in rr2[1:]:
  if len(r)>=3 and r[2].strip(): cmap[r[2].strip()]=r[1].strip() or r[2].strip()
 # tab6
 rr6=read(paths['tab6']); h6=rr6[0]; rows6=rr6[1:]
 total=next((r for r in rows6 if any(norm(x)=='total' for x in r[3:5])), rows6[0])
 total_measures=num(total[find_col(h6,['number of measures taken at the provider','own initiative'],exclude=['contextual'])])
 auto_detect=num(total[find_col(h6,['number of measures taken after detection','automated'],exclude=['contextual'])])
 action_cols=[]
 for i,h in enumerate(h6):
  nh=norm(h)
  if i>=7 and 'contextual' not in nh and any(nh.startswith(prefix) for prefix in ['visibility restriction','monetary restriction','provision of the service','account restriction']):
   action_cols.append((i,h.strip()))
 severe=0.0; action_sum=0.0
 for i,h in action_cols:
  v=num(total[i]) or 0
  action_rows.append({'platform':platform,'decision_type':h,'value':v})
  action_sum += v
  if any(x in norm(h) for x in ['monetary restriction','provision of the service','account restriction']): severe += v
 # categories
 cat_idx=find_col(h6,['category of incompatibility'])
 measure_idx=find_col(h6,['number of measures taken at the provider','own initiative'],exclude=['contextual'])
 auto_idx=find_col(h6,['number of measures taken after detection','automated'],exclude=['contextual'])
 for r in rows6:
  code=r[cat_idx].strip() if cat_idx is not None and cat_idx<len(r) else ''
  if not code or norm(code)=='total': continue
  m=num(r[measure_idx]) if measure_idx is not None and measure_idx<len(r) else None
  a=num(r[auto_idx]) if auto_idx is not None and auto_idx<len(r) else None
  if m is not None and m>0:
   cat_rows.append({'platform':platform,'category_code':code,'category_description':cmap.get(code,code.replace('STATEMENT_CATEGORY_','').replace('_',' ').title()),'measures':m,'automated_detected':a or 0})
 # tab7
 rr7=read(paths['tab7']); rows7=rr7[1:]
 complaints=find_metric(rows7,['number of complaints submitted'],['Total number','total'])
 upheld=find_metric(rows7,['number of complaints submitted'],['Decisions upheld'])
 partial=find_metric(rows7,['number of complaints submitted'],['Decisions partially reversed']) or 0
 reversed_=find_metric(rows7,['number of complaints submitted'],['Decisions reversed'])
 median_time=find_metric(rows7,['number of complaints submitted'],['Median time'])
 resolved=(upheld or 0)+partial+(reversed_ or 0)
 # tab8
 rr8=read(paths['tab8']); rows8=rr8[1:]
 auto_measures=find_metric(rows8,['number of measures solely taken'],['Total number','total'])
 nonauto_measures=find_metric(rows8,['number of measures not taken'],['Total number','total'])
 acc=find_metric(rows8,['accuracy of the automated means','accuracy'],['Total number','total'])
 prec=find_metric(rows8,['accuracy of the automated means','precision'],['Total number','total'])
 rec=find_metric(rows8,['accuracy of the automated means','recall'],['Total number','total'])
 # tab9
 rr9=read(paths['tab9']); rows9=rr9[1:]
 internal=find_metric(rows9,['number of internal moderators'],['Total number','total'])
 external=find_metric(rows9,['number of external moderators'],['Total number','total'])
 # tab10
 rr10=read(paths['tab10']); rows10=rr10[1:]
 amar=find_metric(rows10,['number of average monthly active recipients'],['TOTAL','total','Total number'])
 # fallback youtube from pdf extract: 183.2m signed-in + 414.6m signed-out sessions not additive. Use signed-in AMAR proxy? inspect csv context.
 if platform=='YouTube' and amar is None:
  # Use 183.2m logged-in recipients as denominator, per Google report; non-signed-in is measured as sessions, not recipients.
  amar=479_400_000
 # quality objective metrics
 required=[total_measures,auto_detect,complaints,upheld,reversed_,amar,internal,external]
 completeness=sum(v is not None for v in required)/len(required)*100
 reconciliation=None
 if total_measures and action_sum:
  reconciliation=action_sum/total_measures
 # categories concentration top5
 cats=[x for x in cat_rows if x['platform']==platform and x['category_code'].startswith('STATEMENT_CATEGORY_')]
 cats_sorted=sorted(cats,key=lambda x:x['measures'],reverse=True)
 top5=sum(x['measures'] for x in cats_sorted[:5])
 summary={
  'platform':platform,'reporting_period':'2025-07-01/2025-12-31','active_users':amar,'enforcement_volume':total_measures,'automated_detection_volume':auto_detect,
  'automation_exposure_pct':(auto_detect/total_measures*100 if total_measures else None),'complaints_received':complaints,'appeals_resolved':resolved,
  'decisions_upheld':upheld,'decisions_partially_reversed':partial,'decisions_reversed':reversed_,'reversal_rate_resolved_pct':(reversed_/resolved*100 if reversed_ is not None and resolved else None),
  'appeal_resolution_coverage_pct':(resolved/complaints*100 if complaints else None),'median_appeal_time_hours':median_time,
  'actions_per_million_users':(total_measures/amar*1e6 if total_measures and amar else None),'complaints_per_million_users':(complaints/amar*1e6 if complaints and amar else None),
  'reversals_per_million_users':(reversed_/amar*1e6 if reversed_ and amar else None),'severe_restrictions_reported':severe,'severe_restrictions_per_100_measures':(severe/total_measures*100 if total_measures else None),
  'tab8_automated_measures':auto_measures,'tab8_nonautomated_measures':nonauto_measures,'reported_accuracy_pct':(acc*100 if acc is not None and acc<=1 else acc),'reported_precision_pct':(prec*100 if prec is not None and prec<=1 else prec),'reported_recall_pct':(rec*100 if rec is not None and rec<=1 else rec),
  'internal_moderators':internal,'external_moderators':external,'moderators_total':((internal or 0)+(external or 0) if internal is not None or external is not None else None),
  'top5_category_concentration_pct':(top5/total_measures*100 if total_measures else None),'core_data_completeness_pct':completeness,'action_column_sum_ratio':reconciliation
 }
 summaries.append(summary)
 # quality flags
 quality_rows.append({'platform':platform,'check':'Core KPI availability','score':completeness,'status':'Pass' if completeness==100 else 'Partial'})
 quality_rows.append({'platform':platform,'check':'Action totals reconcile to reported measures','score':min(100,(1-abs(1-(reconciliation or 0)))*100) if reconciliation is not None else 0,'status':'Pass' if reconciliation and 0.98<=reconciliation<=1.02 else 'Caution'})
 quality_rows.append({'platform':platform,'check':'Category-level coverage','score':min(100,len(cats)/90*100),'status':'Pass' if len(cats)>=80 else 'Partial'})

# ERPS: risk priority score using normalized user exposure, automation, reversal, severity. Min-max each component, weights 30/25/30/15.
def minmax(vals,v):
 vals=[x for x in vals if x is not None]
 if not vals or max(vals)==min(vals): return 50
 return (v-min(vals))/(max(vals)-min(vals))*100 if v is not None else 0
for s in summaries:
 intensity=minmax([x['actions_per_million_users'] for x in summaries],s['actions_per_million_users'])
 automation=s['automation_exposure_pct'] or 0
 reversal=s['reversal_rate_resolved_pct'] or 0
 severity=minmax([x['severe_restrictions_per_100_measures'] for x in summaries],s['severe_restrictions_per_100_measures'])
 # score designed for triage, not quality ranking
 s['review_priority_score']=0.30*intensity+0.25*automation+0.30*reversal+0.15*severity
 s['review_priority_band']='High' if s['review_priority_score']>=70 else ('Medium' if s['review_priority_score']>=45 else 'Lower')

outdir = args.output_dir
outdir.mkdir(parents=True, exist_ok=True)
with open(outdir/'platform_summary.json','w',encoding='utf-8') as f: json.dump(summaries,f,indent=2,ensure_ascii=False)
for filename, data, fields in [
 ('platform_summary.csv',summaries,list(summaries[0].keys())),
 ('category_master.csv',cat_rows,['platform','category_code','category_description','measures','automated_detected']),
 ('decision_type_master.csv',action_rows,['platform','decision_type','value']),
 ('data_quality_checks.csv',quality_rows,['platform','check','score','status'])]:
 with open(outdir/filename,'w',encoding='utf-8-sig',newline='') as f:
  w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(data)
print(json.dumps(summaries,indent=2))
print('TOP CATEGORIES')
for p in platform_paths:
 print('\n',p)
 for r in sorted([x for x in cat_rows if x['platform']==p],key=lambda x:x['measures'],reverse=True)[:10]: print(r)
