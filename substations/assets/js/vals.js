// "Values on graphs": one Yes / No choice for every graph in the portal and in the downloads.
// Yes writes the value at each point; where points are close the values stand upright so they still fit.
export const vals = {
  get on() { return localStorage.getItem('ssa.vals') !== '0'; },
  set on(v) { localStorage.setItem('ssa.vals', v ? '1' : '0'); }
};
