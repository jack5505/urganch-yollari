ObjC.import('Foundation');
var s=$.NSString.stringWithContentsOfFileEncodingError('game.js',4,null).js;
try{new Function(s);'SYNTAX OK'}catch(e){'ERR '+e}
