import Cocoa
import WebKit
let args=CommandLine.arguments
let file=URL(fileURLWithPath:args[1]); let out=args[2]; let js=args.count>3 ? args[3] : ""; let wait=args.count>4 ? Double(args[4])! : 4
let app=NSApplication.shared
app.setActivationPolicy(.accessory)
class D:NSObject,WKNavigationDelegate{
  var w:WKWebView!; var win:NSWindow!
  func start(){
    let cfg=WKWebViewConfiguration()
    cfg.preferences.setValue(true, forKey:"allowFileAccessFromFileURLs")
    w=WKWebView(frame:NSRect(x:0,y:0,width:1280,height:720),configuration:cfg)
    win=NSWindow(contentRect:NSRect(x:0,y:0,width:1280,height:720),styleMask:[.borderless],backing:.buffered,defer:false)
    win.contentView=w; win.orderFrontRegardless()
    w.navigationDelegate=self
    w.loadFileURL(file,allowingReadAccessTo:file.deletingLastPathComponent())
  }
  func webView(_ webView:WKWebView,didFinish n:WKNavigation!){
    DispatchQueue.main.asyncAfter(deadline:.now()+3){
      webView.evaluateJavaScript(js.isEmpty ? "1" : js){r,e in
        if let e=e {print("JSERR",e)}
        DispatchQueue.main.asyncAfter(deadline:.now()+wait){
          webView.evaluateJavaScript("window.__log?window.__log.join('\\n'):''"){r,_ in print(r ?? "")}
          let c=WKSnapshotConfiguration()
          webView.takeSnapshot(with:c){img,err in
            if let img=img, let t=img.tiffRepresentation, let b=NSBitmapImageRep(data:t), let p=b.representation(using:.png,properties:[:]){try? p.write(to:URL(fileURLWithPath:out))}
            else {print("snapshot fail",err as Any)}
            exit(0)
          }
        }
      }
    }
  }
}
let d=D(); d.start()
DispatchQueue.main.asyncAfter(deadline:.now()+60){print("timeout");exit(1)}
app.run()
