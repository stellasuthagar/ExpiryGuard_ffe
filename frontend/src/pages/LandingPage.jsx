
import { motion } from 'framer-motion'
import {
  Leaf, ArrowRight, ShieldCheck, ScanLine, BellRing,
  TrendingDown, PackageCheck, Menu, CheckCircle2
} from 'lucide-react'

const features = [
  {
    icon: ScanLine,
    title: 'Smart Date Scanning',
    description: 'Upload grocery packaging images and extract manufacturing and expiry dates automatically.',
    color: 'bg-blue-50 text-blue-600'
  },
  {
    icon: BellRing,
    title: 'Intelligent Expiry Alerts',
    description: 'Know which products need attention before they reach their expiry dates.',
    color: 'bg-amber-50 text-amber-600'
  },
  {
    icon: PackageCheck,
    title: 'Batch-wise Inventory',
    description: 'Manage individual product batches, stock quantities and expiry information.',
    color: 'bg-emerald-50 text-emerald-700'
  },
  {
    icon: TrendingDown,
    title: 'Smart Discount Suggestions',
    description: 'Get discount recommendations for eligible products and reduce unnecessary wastage.',
    color: 'bg-purple-50 text-purple-600'
  }
]

const steps = [
  ['01', 'Create your account', 'Register your grocery store and access your private workspace.'],
  ['02', 'Upload product images', 'Upload packaging images from your computer for date extraction.'],
  ['03', 'Verify and save dates', 'Review extracted manufacturing and expiry dates before saving.'],
  ['04', 'Monitor your inventory', 'Track batches, stock levels and products approaching expiry.'],
  ['05', 'Take smart action', 'Receive alerts and review discount suggestions to reduce wastage.']
]

function LandingPage() {
  return (
    <div className="min-h-screen bg-[#fbfdf9] text-[#173c2c] overflow-hidden">

      {/* Navigation */}
      <nav className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
        <a href="#" className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#174b35] text-white flex items-center justify-center">
            <Leaf size={25} />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">ExpiryGuard</h1>
            <p className="text-[11px] text-gray-500">SMART GROCERY MANAGEMENT</p>
          </div>
        </a>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
          <a href="#how-it-works" className="hover:text-emerald-700">How it works</a>
          <a href="#features" className="hover:text-emerald-700">Features</a>
          <a href="#about" className="hover:text-emerald-700">About</a>
        </div>

        <div className="flex items-center gap-3">
          <a href="/login" className="hidden sm:block text-sm font-semibold hover:text-emerald-700">
            Login
          </a>
          <a href="/signup" className="bg-[#174b35] hover:bg-[#103b29] text-white px-5 py-3 rounded-xl text-sm font-semibold transition shadow-lg shadow-emerald-900/10">
            Get Started <ArrowRight size={15} className="inline ml-1" />
          </a>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative max-w-7xl mx-auto px-6 pt-12 pb-20 md:pt-20 md:pb-28">
        <div className="absolute top-10 right-0 w-96 h-96 bg-emerald-100 rounded-full blur-3xl opacity-50 -z-0" />

        <div className="grid lg:grid-cols-2 gap-14 items-center relative z-10">

          <motion.div
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-full px-4 py-2 text-xs font-semibold text-emerald-800 mb-7">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              SMART INVENTORY. LESS WASTAGE.
            </div>

            <h2 className="text-5xl md:text-6xl xl:text-7xl font-extrabold leading-[1.08] tracking-tight">
              Save your stock.
              <span className="block text-[#23945d] mt-2">Protect your</span>
              <span className="block">business.</span>
            </h2>

            <p className="mt-7 text-gray-600 text-lg leading-8 max-w-xl">
              A smarter way for small-scale grocery sellers to manage inventory,
              track expiry dates and prevent avoidable product wastage.
            </p>

            <div className="flex flex-wrap gap-4 mt-9">
              <a href="/signup" className="bg-[#174b35] hover:bg-[#103b29] text-white px-7 py-4 rounded-xl font-semibold shadow-xl shadow-emerald-900/15 transition hover:-translate-y-1">
                Start managing inventory <ArrowRight className="inline ml-2" size={18} />
              </a>
              <a href="#how-it-works" className="bg-white border border-gray-200 hover:border-emerald-500 px-7 py-4 rounded-xl font-semibold transition">
                Discover how it works
              </a>
            </div>

            <div className="flex flex-wrap gap-5 mt-9 text-sm text-gray-500">
              <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-600"/> Easy to use</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-600"/> Smart expiry tracking</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={17} className="text-emerald-600"/> Seller-focused</span>
            </div>
          </motion.div>

          {/* Visual dashboard illustration */}
          <motion.div
            initial={{ opacity: 0, scale: 0.88, x: 30 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="relative"
          >
            <div className="absolute -inset-5 bg-gradient-to-br from-emerald-100 to-lime-100 rounded-[2.5rem] blur-xl opacity-70" />

            <div className="relative bg-white rounded-[2rem] shadow-2xl shadow-emerald-900/10 border border-emerald-50 p-5 md:p-7">
              <div className="flex justify-between items-center mb-7">
                <div>
                  <p className="text-xs text-gray-400">INVENTORY OVERVIEW</p>
                  <h3 className="text-xl font-bold mt-1">Your store at a glance</h3>
                </div>
                <div className="bg-emerald-50 text-emerald-700 p-3 rounded-xl">
                  <Leaf size={23}/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#f0f8f2] rounded-2xl p-4">
                  <PackageCheck className="text-emerald-700 mb-3" size={23}/>
                  <p className="text-2xl font-extrabold">128</p>
                  <p className="text-xs text-gray-500 mt-1">Products tracked</p>
                </div>
                <div className="bg-amber-50 rounded-2xl p-4">
                  <BellRing className="text-amber-600 mb-3" size={23}/>
                  <p className="text-2xl font-extrabold">12</p>
                  <p className="text-xs text-gray-500 mt-1">Expiry alerts</p>
                </div>
              </div>

              <div className="mt-5 border border-gray-100 rounded-2xl p-4">
                <div className="flex justify-between items-center mb-4">
                  <p className="font-bold text-sm">Inventory health</p>
                  <span className="text-xs text-emerald-700 font-semibold">Overview</span>
                </div>
                {[
                  ['Fresh stock', '78%', 'bg-emerald-500', '78%'],
                  ['Expiring soon', '15%', 'bg-amber-400', '15%'],
                  ['Low stock', '7%', 'bg-rose-400', '7%']
                ].map(item => (
                  <div key={item[0]} className="mb-4 last:mb-0">
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-gray-500">{item[0]}</span>
                      <span className="font-bold">{item[1]}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: item[3] }}
                        transition={{ duration: 1.2, delay: 0.7 }}
                        className={`h-full rounded-full ${item[2]}`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <motion.div
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute -right-4 md:-right-8 top-28 bg-white rounded-2xl shadow-xl border border-gray-100 p-4 max-w-48"
              >
                <div className="flex items-center gap-2 text-amber-600">
                  <BellRing size={18}/>
                  <span className="text-xs font-bold">Expiry reminder</span>
                </div>
                <p className="text-sm font-bold mt-2">Milk batch alert</p>
                <p className="text-xs text-gray-500 mt-1">Review this batch soon.</p>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="bg-[#174b35] text-white py-7">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {['Expiry monitoring', 'OCR date scanning', 'Batch management', 'Stock alerts'].map(item => (
            <p key={item} className="text-sm font-semibold flex items-center justify-center gap-2">
              <CheckCircle2 size={17} className="text-emerald-300"/> {item}
            </p>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-emerald-700 text-sm font-bold tracking-widest uppercase">What we offer</p>
          <h2 className="text-4xl md:text-5xl font-extrabold mt-4 tracking-tight">
            Everything your store needs.
          </h2>
          <p className="text-gray-500 mt-5 leading-7">
            Simple tools that help grocery sellers stay organised, make informed decisions and reduce wastage.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((feature, index) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.12 }}
                whileHover={{ y: -8 }}
                className="bg-white border border-gray-100 rounded-3xl p-7 shadow-sm hover:shadow-xl transition-shadow"
              >
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${feature.color}`}>
                  <Icon size={26}/>
                </div>
                <h3 className="font-bold text-lg mt-6">{feature.title}</h3>
                <p className="text-sm text-gray-500 leading-6 mt-3">{feature.description}</p>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-[#f0f7f1] py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-emerald-700 text-sm font-bold tracking-widest uppercase">Simple process</p>
            <h2 className="text-4xl md:text-5xl font-extrabold mt-4">How ExpiryGuard works</h2>
            <p className="text-gray-500 mt-5">From product scanning to smarter stock decisions, everything in one place.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {steps.map((step, index) => (
              <motion.div
                key={step[0]}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl p-6 border border-emerald-100"
              >
                <span className="text-4xl font-black text-emerald-100">{step[0]}</span>
                <h3 className="font-bold mt-5">{step[1]}</h3>
                <p className="text-sm text-gray-500 mt-3 leading-6">{step[2]}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="max-w-7xl mx-auto px-6 py-24">
        <div className="bg-[#153f2d] rounded-[2rem] p-9 md:p-16 text-white relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-72 h-72 bg-emerald-400/20 rounded-full blur-3xl"/>
          <div className="relative max-w-2xl">
            <ShieldCheck size={38} className="text-emerald-300"/>
            <h2 className="text-3xl md:text-4xl font-extrabold mt-6">Designed for small-scale grocery sellers.</h2>
            <p className="text-emerald-100 leading-7 mt-5">
              Every seller gets a private account and a dedicated inventory workspace.
              Your products, batches and stock information remain separate from other sellers.
            </p>
            <a href="/signup" className="inline-flex items-center gap-2 bg-white text-[#174b35] px-6 py-4 rounded-xl font-bold mt-8 hover:bg-emerald-50 transition">
              Create your seller account <ArrowRight size={18}/>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between gap-4 text-sm text-gray-500">
          <p>© 2026 ExpiryGuard. Smarter grocery inventory management.</p>
          <p>Built to help reduce product wastage.</p>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
