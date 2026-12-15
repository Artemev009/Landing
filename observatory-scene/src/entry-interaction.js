// Only overview surface clicks use this sequence; dragging never calls it.
export class OverviewActivation{
 constructor(){this.armed=false;}
 reset(){this.armed=false;}
 activate(){if(!this.armed){this.armed=true;return 'dome';}return 'entry';}
}
