// this page's background is the homepage's wall of code. It opens with it, or with the wall of the page before
switchBackground({
  ready: wallReady,
  show: () => wall.hold(layout, takeWall()),
  open: (point) => wall.start(layout, point),
  close: (point, ahead) => wall.stop(point, ahead),
});
