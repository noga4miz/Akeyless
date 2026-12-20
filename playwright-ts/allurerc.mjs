import { defineConfig } from 'allure';

// One single-file report (index.html) built from several results folders (Environment + UI).
export default defineConfig({
  name: 'Akeyless lab - CI',
  output: './allure-report',
  plugins: {
    awesome: {
      options: {
        singleFile: true,
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
});
