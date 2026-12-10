import Foundation
import CoreLocation
import UserNotifications
import Capacitor

// Détection de la salle en arrière-plan (géorepérage iOS).
// iOS réveille Grind quand on entre dans la zone de la salle, même si l'appli est fermée :
// on envoie une notif « T'es à la salle » et on note l'heure d'arrivée pour ouvrir la fiche de validation.
final class GymFenceManager: NSObject, CLLocationManagerDelegate {
    static let shared = GymFenceManager()
    static let regionId = "grind.gym"

    private let lm = CLLocationManager()
    private let store = UserDefaults.standard
    private var pending: CAPPluginCall?

    override init() {
        super.init()
        lm.delegate = self
    }

    static func today() -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f.string(from: Date())
    }

    // Surveille la zone de la salle, puis demande l'accès « Toujours » (nécessaire appli fermée)
    func start(lat: Double, lng: Double, radius: Double, name: String, call: CAPPluginCall) {
        store.set(name, forKey: "grind.gymName")
        stopMonitoring()
        if CLLocationManager.isMonitoringAvailable(for: CLCircularRegion.self) {
            let r = CLCircularRegion(
                center: CLLocationCoordinate2D(latitude: lat, longitude: lng),
                radius: min(max(radius, 100), lm.maximumRegionMonitoringDistance),
                identifier: GymFenceManager.regionId
            )
            r.notifyOnEntry = true
            r.notifyOnExit = false
            lm.startMonitoring(for: r)
        }
        askAuthorization(call)
    }

    func stopMonitoring() {
        for r in lm.monitoredRegions where r.identifier == GymFenceManager.regionId {
            lm.stopMonitoring(for: r)
        }
    }

    private func askAuthorization(_ call: CAPPluginCall) {
        switch lm.authorizationStatus {
        case .notDetermined:
            pending = call
            lm.requestWhenInUseAuthorization()
        case .authorizedWhenInUse:
            if store.bool(forKey: "grind.askedAlways") {
                call.resolve(["granted": false])
            } else {
                store.set(true, forKey: "grind.askedAlways")
                pending = call
                lm.requestAlwaysAuthorization()
                // Si iOS n'affiche pas la question, on ne bloque pas l'appli
                DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in self?.finish() }
            }
        case .authorizedAlways:
            call.resolve(["granted": true])
        default:
            call.resolve(["granted": false])
        }
    }

    private func finish() {
        guard let call = pending else { return }
        pending = nil
        call.resolve(["granted": lm.authorizationStatus == .authorizedAlways])
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        guard pending != nil else { return }
        switch manager.authorizationStatus {
        case .notDetermined:
            return
        case .authorizedWhenInUse where !store.bool(forKey: "grind.askedAlways"):
            store.set(true, forKey: "grind.askedAlways")
            manager.requestAlwaysAuthorization()
            DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in self?.finish() }
        default:
            finish()
        }
    }

    func locationManager(_ manager: CLLocationManager, didEnterRegion region: CLRegion) {
        guard region.identifier == GymFenceManager.regionId else { return }
        let day = GymFenceManager.today()
        store.set(Date().timeIntervalSince1970, forKey: "grind.arrivedAt")
        // Une seule notif par jour, et rien si la séance est déjà validée
        if store.string(forKey: "grind.doneDay") == day || store.string(forKey: "grind.notifiedDay") == day { return }
        store.set(day, forKey: "grind.notifiedDay")
        let c = UNMutableNotificationContent()
        c.title = "T'es à la salle 💪"
        c.body = "Valide ta séance en un tap pour garder ta série 🔥"
        c.sound = .default
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "grind.arrival", content: c, trigger: nil))
    }

    func locationManager(_ manager: CLLocationManager, monitoringDidFailFor region: CLRegion?, withError error: Error) {}

    // Arrivée détectée il y a moins de 4 h aujourd'hui ? (lu une seule fois)
    func consumeArrival() -> Bool {
        let at = store.double(forKey: "grind.arrivedAt")
        guard at > 0 else { return false }
        store.removeObject(forKey: "grind.arrivedAt")
        let d = Date(timeIntervalSince1970: at)
        return Date().timeIntervalSince(d) < 4 * 3600 && Calendar.current.isDateInToday(d)
    }

    func setDoneDay(_ day: String) {
        store.set(day, forKey: "grind.doneDay")
    }
}

@objc(GymFencePlugin)
public class GymFencePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GymFencePlugin"
    public let jsName = "GymFence"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "consumeArrival", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setDoneDay", returnType: CAPPluginReturnPromise),
    ]

    @objc func start(_ call: CAPPluginCall) {
        guard let lat = call.getDouble("lat"), let lng = call.getDouble("lng") else {
            call.reject("Position de la salle manquante")
            return
        }
        let radius = call.getDouble("radius") ?? 150
        let name = call.getString("name") ?? "ta salle"
        DispatchQueue.main.async {
            GymFenceManager.shared.start(lat: lat, lng: lng, radius: radius, name: name, call: call)
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            GymFenceManager.shared.stopMonitoring()
            call.resolve()
        }
    }

    @objc func consumeArrival(_ call: CAPPluginCall) {
        call.resolve(["arrived": GymFenceManager.shared.consumeArrival()])
    }

    @objc func setDoneDay(_ call: CAPPluginCall) {
        GymFenceManager.shared.setDoneDay(call.getString("day") ?? GymFenceManager.today())
        call.resolve()
    }
}

// Vue Capacitor de Grind : enregistre le plugin maison
class GrindBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(GymFencePlugin())
    }
}
