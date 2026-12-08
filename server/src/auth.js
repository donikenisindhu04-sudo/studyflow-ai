import jwt from 'jsonwebtoken';
export function signToken(user){return jwt.sign({sub:user.id,role:user.role},process.env.JWT_SECRET,{expiresIn:'7d'});}
export function auth(req,res,next){const h=req.headers.authorization||'';const token=h.startsWith('Bearer ')?h.slice(7):null;if(!token)return res.status(401).json({error:'Authentication required'});try{req.auth=jwt.verify(token,process.env.JWT_SECRET);next();}catch{return res.status(401).json({error:'Session expired or invalid'});}}
export const allowRoles=(...roles)=>(req,res,next)=>roles.includes(req.auth?.role)?next():res.status(403).json({error:'You do not have permission to perform this action'});
