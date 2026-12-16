import reviewRows from '../../../scripts/seoul-model-review.json';
export const guideLabels={meets:'기준 충족',improve:'개선 필요',check:'대조 필요'} as const;
export type Verdict=keyof typeof guideLabels;
const byId=new Map(reviewRows.map(r=>[r.id,r]));
export function modelReview(id:string,filename:string){
 const r=byId.get(id);
 if(r&&r.filename===filename&&r.verdict in guideLabels)return {...r,verdict:r.verdict as Verdict};
 return {stage:'검토 전',verdict:'check' as const,reason:'이 버전의 형태 대조 기록이 필요합니다.'};
}
