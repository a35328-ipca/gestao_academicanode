const checkSession = (req, res, next) => {
  if (!req.session.user_id) {
    return res.redirect('/auth/login');
  }
  
  // Timeout control: 30 minutes
  const SESSION_TIMEOUT = 1800 * 1000; // 30 minutes in ms
  if (req.session.last_activity && (Date.now() - req.session.last_activity) > SESSION_TIMEOUT) {
    req.session.destroy(() => {
      res.redirect('/auth/login?timeout=1');
    });
    return;
  }
  
  req.session.last_activity = Date.now();
  next();
};

const requireRole = (...roles) => {
  return [
    checkSession,
    (req, res, next) => {
      if (!roles.includes(req.session.perfil)) {
        return res.status(403).send('Acesso negado. Perfil não autorizado.');
      }
      next();
    }
  ];
};

module.exports = {
  checkSession,
  requireRole
};
