import SwiftUI

struct ArrivalSeal: View {
    @State private var arrived = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        Image(systemName: "checkmark.seal.fill")
            .font(.system(size: 64))
            .foregroundStyle(.green)
            .scaleEffect(arrived ? 1 : 0.4)
            .opacity(arrived ? 1 : 0)
            .sensoryFeedback(.success, trigger: arrived)
            .onAppear {
                let anim: Animation = reduceMotion
                    ? .easeOut(duration: 0.2)
                    : .spring(response: 0.5, dampingFraction: 0.5).delay(0.15)
                withAnimation(anim) { arrived = true }
            }
    }
}
