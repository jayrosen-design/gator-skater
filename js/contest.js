// A skate jam: the locals' real scores against yours, for as long as the run
// clock is going.
const RANK = ['1st', '2nd', '3rd', '4th', '5th', '6th'];

export class Contest {
  constructor(name, riders) {
    this.name = name;
    this.rivals = riders.list.filter((r) => r.rival);
    this.rivals.forEach((r) => {
      r.points = 0; // eslint-disable-line no-param-reassign
    });
    this.leader = null;
    this.news = [];
    this.update(0);
  }

  update(score) {
    this.table = [
      { name: 'You', points: Math.round(score), you: true },
      ...this.rivals.map((r) => ({ name: r.name, points: Math.round(r.points) })),
    ].sort((a, b) => b.points - a.points || (a.you ? 1 : -1));
    this.place = this.table.findIndex((r) => r.you) + 1;
    this.rank = RANK[this.place - 1];
    const [top] = this.table;
    if (top.points > 0 && top.name !== this.leader) {
      if (this.leader) this.news.push({ type: 'lead', name: top.name, you: !!top.you });
      this.leader = top.name;
    }
  }
}
