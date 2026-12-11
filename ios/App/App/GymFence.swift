import Foundation
import CoreLocation
import UserNotifications
import Capacitor
import HealthKit
import AppIntents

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
        CAPPluginMethod(name: "consumeAction", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "healthAuth", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "saveWorkout", returnType: CAPPluginReturnPromise),
    ]
    private let health = HKHealthStore()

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

// MARK: - Raccourcis (appui long sur l'icône) et Siri → action gardée jusqu'à ce que l'appli la lise
enum GrindActions {
    static func set(_ action: String) { UserDefaults.standard.set(action, forKey: "grind.action") }
    static func consume() -> String? {
        let a = UserDefaults.standard.string(forKey: "grind.action")
        UserDefaults.standard.removeObject(forKey: "grind.action")
        return a
    }
    static func handle(_ item: UIApplicationShortcutItem) -> Bool {
        guard let a = item.type.split(separator: ".").last else { return false }
        set(String(a))
        return true
    }
}

extension GymFencePlugin {
    @objc func consumeAction(_ call: CAPPluginCall) {
        call.resolve(["action": GrindActions.consume() ?? NSNull()])
    }

    // MARK: Santé : écrire les séances (type Musculation)
    @objc func healthAuth(_ call: CAPPluginCall) {
        guard HKHealthStore.isHealthDataAvailable(), let energy = HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned) else {
            call.resolve(["granted": false]); return
        }
        health.requestAuthorization(toShare: [HKObjectType.workoutType(), energy], read: nil) { _, _ in
            call.resolve(["granted": self.health.authorizationStatus(for: HKObjectType.workoutType()) == .sharingAuthorized])
        }
    }

    @objc func saveWorkout(_ call: CAPPluginCall) {
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        guard HKHealthStore.isHealthDataAvailable(),
              let s = call.getString("startDate").flatMap({ iso.date(from: $0) }),
              let e = call.getString("endDate").flatMap({ iso.date(from: $0) }), e > s else {
            call.reject("Dates invalides"); return
        }
        guard health.authorizationStatus(for: HKObjectType.workoutType()) == .sharingAuthorized else {
            call.reject("Accès Santé refusé"); return
        }
        let config = HKWorkoutConfiguration()
        config.activityType = .traditionalStrengthTraining
        config.locationType = .indoor
        let builder = HKWorkoutBuilder(healthStore: health, configuration: config, device: .local())
        let kcal = call.getDouble("calories") ?? 0
        let title = call.getString("title") ?? "Grind"
        builder.beginCollection(withStart: s) { ok, err in
            guard ok else { call.reject(err?.localizedDescription ?? "Santé indisponible"); return }
            var samples: [HKSample] = []
            if kcal > 0, let t = HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned) {
                samples.append(HKQuantitySample(type: t, quantity: HKQuantity(unit: .kilocalorie(), doubleValue: kcal), start: s, end: e))
            }
            builder.add(samples) { _, _ in
                builder.addMetadata([HKMetadataKeyWorkoutBrandName: title]) { _, _ in
                    builder.endCollection(withEnd: e) { _, _ in
                        builder.finishWorkout { w, err in
                            if w != nil { call.resolve() } else { call.reject(err?.localizedDescription ?? "Échec") }
                        }
                    }
                }
            }
        }
    }
}

// MARK: - Siri / Raccourcis : « Dis Siri, lance ma séance dans Grind »
@available(iOS 16.0, *)
struct StartSessionIntent: AppIntent {
    static let title: LocalizedStringResource = "Démarrer ma séance"
    static let description = IntentDescription("Ouvre Grind sur ta séance du jour pour noter tes séries.")
    static let openAppWhenRun: Bool = true
    @MainActor func perform() async throws -> some IntentResult {
        GrindActions.set("session")
        return .result()
    }
}

@available(iOS 16.0, *)
struct FlemmeIntent: AppIntent {
    static let title: LocalizedStringResource = "J'ai la flemme"
    static let description = IntentDescription("Grind t'aide à y aller quand même.")
    static let openAppWhenRun: Bool = true
    @MainActor func perform() async throws -> some IntentResult {
        GrindActions.set("flemme")
        return .result()
    }
}

@available(iOS 16.0, *)
struct PerfsIntent: AppIntent {
    static let title: LocalizedStringResource = "Mes records"
    static let description = IntentDescription("Affiche tes records et ta progression.")
    static let openAppWhenRun: Bool = true
    @MainActor func perform() async throws -> some IntentResult {
        GrindActions.set("perfs")
        return .result()
    }
}

@available(iOS 16.0, *)
struct GrindShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: StartSessionIntent(), phrases: [
            "Lance ma séance dans \(.applicationName)",
            "Démarre ma séance avec \(.applicationName)",
            "Séance \(.applicationName)",
        ])
        AppShortcut(intent: FlemmeIntent(), phrases: [
            "J'ai la flemme \(.applicationName)",
            "\(.applicationName) j'ai la flemme",
        ])
        AppShortcut(intent: PerfsIntent(), phrases: [
            "Mes records \(.applicationName)",
            "Montre mes records dans \(.applicationName)",
        ])
    }
}

// Vue Capacitor de Grind : enregistre le plugin maison
class GrindBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(GymFencePlugin())
    }
}
