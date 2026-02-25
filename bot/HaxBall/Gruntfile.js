require('dotenv').config();

module.exports = function(grunt) {

  const src = sources(['settings', 'maps', 'bad-words', 'utils', 'lib', 'bot', 'game', 'commands', 'room']);

  const banner = '/*! <%= pkg.name %> <%= pkg.version %> (<%= grunt.template.today("dd/mm/yyyy") %>) */\n';
  
  const concatDev = 'output/<%= pkg.name %>.dev.js';
  const concatProd = 'output/<%= pkg.name %>.prod.js';
  const minified = 'output/<%= pkg.name %>.min.js';

  const replaceApiSecret = replacement('API_SECRET', process.env['API_SECRET']);
  const replaceApiBaseUrl = replacement('API_BASE_URL', process.env['API_BASE_URL']);

  // Project configuration
  grunt.initConfig({
    // Replace template pkg variables
    pkg: grunt.file.readJSON('package.json'),
    // Concatenate source files into a single file
    concat: {
      dev: {
        options: {
          banner: banner + '\n'
        },
        src,
        dest: concatDev,
        nonull: true,
      },
      prod: {
        options: {
          banner,
          separator: ';\n'
        },
        src,
        dest: concatProd,
        nonull: true
      },
    },
    // Replace environment variables in the source files
    'string-replace': {
      'dev-headless': {
        src: concatDev,
        dest: concatDev,
        options: {
          replacements: [
            replacement('ENV', 'dev'),
            replacement('BUILD', 'headless'),
            replacement('TOKEN', process.env['TOKEN']),
            replaceApiSecret,
            replaceApiBaseUrl
          ],
        },
      },
      'dev-node': {
        src: concatDev,
        dest: concatDev,
        options: {
          replacements: [
            replacement('ENV', 'dev'),
            replacement('BUILD', 'node'),
            replacement('TOKEN', process.env['TOKEN']),
            replaceApiSecret,
            replaceApiBaseUrl
          ],
        },
      },
      prod: {
        src: concatProd,
        dest: concatProd,
        options: {
          replacements: [
            replacement('ENV', 'prod'),
            replacement('BUILD', 'node'),
            replaceApiSecret,
            replaceApiBaseUrl
          ],
        },
      },
    },
    // Uglify and minify source files
    uglify: {
      options: {
        banner
      },
      build: {
        src: concatProd,
        dest: minified
      }
    },
    // Build maps with python
    shell: {
      maps: {
        options: {
          stdout: true
        },
        command: commands(['cd ../../maps/', 'python build-stadiums.py billiards.yml', 'python build-stadiums.py billiards.yml --raw']),
      }
    },
    // Remove intermediate files
    clean: {
      prod: [concatProd],
      all: ['output/']
    },
    // Log the generated files
    log: {
      dev: concatDev,
      staging: concatProd,
      prod: minified,
    },
  });

  // Load plugins
  grunt.loadNpmTasks('grunt-contrib-concat'); // https://github.com/gruntjs/grunt-contrib-concat
  grunt.loadNpmTasks('grunt-string-replace'); // https://github.com/eruizdechavez/grunt-string-replace
  grunt.loadNpmTasks('grunt-contrib-uglify-es'); // https://github.com/gruntjs/grunt-contrib-uglify/tree/harmony
  grunt.loadNpmTasks('grunt-contrib-clean'); // https://github.com/gruntjs/grunt-contrib-clean
  grunt.loadNpmTasks('grunt-shell'); // https://github.com/sindresorhus/grunt-shell

  grunt.registerMultiTask('log', 'Log output information', function logTask() {
    log(this.data);
  });

  // Map task
  grunt.registerTask('maps', ['shell:maps']);

  // Prod tasks
  grunt.registerTask('prod', ['concat:prod', 'string-replace:prod', 'uglify', 'clean:prod', 'log:prod']);
  grunt.registerTask('prod-maps', ['maps', 'prod']);
  grunt.registerTask('default', ['prod']);

  // Staging tasks (prod environment but not minified for debugging purposes)
  grunt.registerTask('staging', ['concat:prod', 'string-replace:prod', 'log:staging']);

  // Dev tasks
  grunt.registerTask('dev', ['concat:dev', 'string-replace:dev-headless', 'log:dev']);
  grunt.registerTask('dev-node', ['concat:dev', 'string-replace:dev-node', 'log:dev']);
  grunt.registerTask('dev-maps', ['maps', 'dev']);
  grunt.registerTask('clear', ['clean:all']);

  function log(text) {
    if (text instanceof Array) {
      for (let t of text) {
        log(t);
      }
    } else {
      grunt.log.writeln(grunt.template.process(text));
    }
  }
};

function sources(files, dir = 'src') {
  const src = [];

  files.forEach(file => src.push(`${dir}/${file}.js`));

  return src;
}

function commands(exec, echo = true) {
  const cmds = [];

  if (exec instanceof Array) {
    exec.forEach(command => {
      if (typeof command === 'string') {
        if (echo) {
          cmds.push(`echo "${command}"`);
        }
        cmds.push(command);
      }
    });
  }

  return cmds.join(' && ');
}

function replacement(key, value, stringOnly = true) {
  const keyVariable = escapeRegex('$' + key);

  const regex = stringOnly ? `(')${keyVariable}'|(")${keyVariable}"|(\`)${keyVariable}\`` : keyVariable;

  const replacement = stringOnly ? `$1${escapeRegex(value)}$1` : escapeRegex(value);

  return { pattern: new RegExp(regex, 'g'), replacement };
}

function escapeRegex(s) {
  return s.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
}
